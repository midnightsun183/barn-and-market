-- Reservations for pickup (docs/plans/MVP.md, T1).
--
--   products ──┐
--              ├── stock_days (how many more can be reserved, per product and pickup time)
--   pickup_dates ┘        └── stock_events (append-only history of every change)
--        │
--        └── orders (one farm, one pickup time) ── order_items (name, unit, price copied)
--
-- Stock, order, history and email are written in one transaction by the domain commands.

create type public.order_status as enum ('requested', 'confirmed', 'picked_up', 'declined', 'cancelled');

alter table public.seller_accounts add column payment_note text not null default '' check (length(payment_note) <= 300);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  name text not null check (length(name) between 2 and 80),
  unit text not null check (length(unit) between 1 and 20),
  price_cents int not null check (price_cents between 0 and 999999),
  description text not null default '' check (length(description) <= 500),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_seller on public.products (seller_account_id);

-- One-off pickup times. Times are the farm's local clock, stored without a time zone.
-- at_farm: the pickup happens at the seller's own address. Only then may a confirmed
-- shopper see that address; a market or drop-off pickup never reveals where they live.
create table public.pickup_dates (
  id uuid primary key default gen_random_uuid(),
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  pickup_on date not null,
  starts_at time not null,
  ends_at time not null,
  where_note text not null default '' check (length(where_note) <= 200),
  at_farm boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index pickup_dates_seller on public.pickup_dates (seller_account_id, pickup_on);

create table public.stock_days (
  product_id uuid not null references public.products (id) on delete cascade,
  pickup_date_id uuid not null references public.pickup_dates (id) on delete cascade,
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  available int not null check (available between 0 and 9999),
  updated_at timestamptz not null default now(),
  primary key (product_id, pickup_date_id)
);
create index stock_days_pickup on public.stock_days (pickup_date_id);

create table public.stock_events (
  id bigint generated always as identity primary key,
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  product_id uuid not null,
  pickup_date_id uuid not null,
  change int not null,
  available_after int not null,
  reason text not null check (reason in ('set', 'reserved', 'released')),
  order_id uuid,
  actor_id uuid,
  created_at timestamptz not null default now()
);
create index stock_events_pickup on public.stock_events (pickup_date_id, product_id);

-- id has no default: the reserve page makes it, so a double tap can't reserve twice.
create table public.orders (
  id uuid primary key,
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  pickup_date_id uuid not null references public.pickup_dates (id),
  shopper_id uuid references public.profiles (id) on delete set null,
  shopper_name text not null check (length(shopper_name) between 1 and 80),
  note text not null default '' check (length(note) <= 500),
  status public.order_status not null default 'requested',
  total_cents int not null check (total_cents >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_seller_pickup on public.orders (seller_account_id, pickup_date_id);
create index orders_shopper on public.orders (shopper_id);

create table public.order_items (
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  name text not null,
  unit text not null,
  price_cents int not null check (price_cents between 0 and 999999),
  quantity int not null check (quantity between 1 and 999),
  primary key (order_id, product_id)
);

-- Access rules. 20261214000002_access_rules.sql only covered the tables that existed then.
do $$ declare t text; begin
  foreach t in array array['products', 'pickup_dates', 'stock_days', 'stock_events', 'orders', 'order_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('create policy writer on public.%I to app_writer using (true) with check (true)', t);
  end loop;
end $$;

grant select on public.products, public.pickup_dates, public.stock_days, public.stock_events, public.orders, public.order_items to app_reader;
-- You can see these if you can see the farm: the seller_accounts rule applies inside the subquery.
create policy read_listed on public.products for select to app_reader
  using (exists (select 1 from public.seller_accounts s where s.id = seller_account_id) and (archived_at is null or app.is_member(seller_account_id)));
create policy read_listed on public.pickup_dates for select to app_reader
  using (exists (select 1 from public.seller_accounts s where s.id = seller_account_id) and (deleted_at is null or app.is_member(seller_account_id)));
-- A shopper keeps seeing the pickup time they reserved for, even after the farm leaves.
-- The orders rule applies inside the subquery, so this is only ever their own.
create policy read_reserved on public.pickup_dates for select to app_reader
  using (exists (select 1 from public.orders o where o.pickup_date_id = pickup_dates.id));
create policy read_listed on public.stock_days for select to app_reader
  using (exists (select 1 from public.seller_accounts s where s.id = seller_account_id));
create policy read_member on public.stock_events for select to app_reader
  using (app.is_member(seller_account_id) or app.is_admin());
create policy read_own on public.orders for select to app_reader
  using (shopper_id = app.user_id() or app.is_member(seller_account_id) or app.is_admin());
-- The orders rule applies inside the subquery.
create policy read_own on public.order_items for select to app_reader
  using (exists (select 1 from public.orders o where o.id = order_id));

-- A shopper sees a hidden address only while all of these hold:
--   the seller chose "only people whose reservation I accept",
--   the shopper's reservation is confirmed (not yet picked up), and
--   that pickup happens at the farm.
create policy read_confirmed_shopper on public.private_places for select to app_reader
  using (exists (
    select 1 from public.places p
    join public.orders o on o.seller_account_id = p.seller_account_id
    join public.pickup_dates d on d.id = o.pickup_date_id
    where p.id = place_id and p.visibility = 'on_acceptance'
      and o.shopper_id = app.user_id() and o.status = 'confirmed' and d.at_farm
  ));

grant select on public.products, public.pickup_dates, public.stock_days, public.stock_events, public.orders, public.order_items to app_writer;
grant insert, update on public.products, public.pickup_dates, public.stock_days, public.orders to app_writer;
grant insert on public.stock_events, public.order_items to app_writer;
grant usage on all sequences in schema public to app_writer;

do $$ declare t text; begin
  foreach t in array array['products', 'pickup_dates', 'stock_days', 'orders'] loop
    execute format('create trigger touch before update on public.%I for each row execute function app.touch_updated_at()', t);
  end loop;
end $$;
