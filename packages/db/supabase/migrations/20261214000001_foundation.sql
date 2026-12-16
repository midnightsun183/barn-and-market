-- Roles and default rights.
--
--   browser (anon, authenticated) --> no rights on any table
--   server  (app_server login)    --> set local role app_reader --> reads, filtered by RLS
--                                 --> set local role app_writer --> writes, only from commands
--
-- After the first deploy, give the login a password outside of git:
--   alter role app_server with login password '...';

create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;

do $$ begin
  if not exists (select from pg_roles where rolname = 'app_reader') then create role app_reader nologin; end if;
  if not exists (select from pg_roles where rolname = 'app_writer') then create role app_writer nologin; end if;
  if not exists (select from pg_roles where rolname = 'app_server') then create role app_server nologin noinherit; end if;
end $$;
grant app_reader, app_writer to app_server;

grant usage on schema public, extensions to app_reader, app_writer;

-- Supabase gives browser roles rights on new tables by default. Turn that off.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

create schema if not exists app;
grant usage on schema app to app_reader, app_writer;

-- The signed-in person, set by the server for one transaction. Null when signed out.
create function app.user_id() returns uuid
language sql stable set search_path = ''
as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;

create function app.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

create type public.seller_kind as enum ('farm', 'stand', 'csa', 'gardener', 'restaurant_store', 'market');
create type public.seller_status as enum ('unclaimed', 'claimed', 'removed');
create type public.member_role as enum ('owner', 'staff');
create type public.primary_role as enum ('shopper', 'gardener', 'grower', 'business');
create type public.location_visibility as enum ('exact', 'area', 'on_acceptance');
create type public.claim_status as enum ('code_sent', 'in_review', 'approved', 'rejected');
create type public.request_status as enum ('open', 'approved', 'rejected');
create type public.notice_status as enum ('pending', 'sent', 'failed');

create table public.profiles (
  id uuid primary key,
  display_name text not null default '' check (length(display_name) <= 80),
  primary_role public.primary_role,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.admins (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.seller_accounts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 2 and 120),
  kind public.seller_kind not null,
  status public.seller_status not null,
  description text not null default '' check (length(description) <= 2000),
  offerings text not null default '' check (length(offerings) <= 500),
  website_url text check (website_url ~ '^https?://'),
  country char(2) not null default 'US',
  currency char(3) not null default 'USD',
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index seller_accounts_name_trgm on public.seller_accounts using gin (lower(name) extensions.gin_trgm_ops);
create index seller_accounts_offerings_trgm on public.seller_accounts using gin (lower(offerings) extensions.gin_trgm_ops);

create table public.memberships (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (profile_id, seller_account_id)
);
create index memberships_seller on public.memberships (seller_account_id);

-- PUBLIC location. Anyone may read every column, so a hidden address must never
-- be written here. The check below refuses one even if the code gets it wrong.
create table public.places (
  id uuid primary key default gen_random_uuid(),
  seller_account_id uuid not null unique references public.seller_accounts (id) on delete cascade,
  town text not null,
  state char(2) not null,
  visibility public.location_visibility not null,
  public_address text,
  point extensions.geography (Point, 4326) not null,
  point_is_exact boolean not null,
  time_zone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hidden_address_stays_private
    check (visibility = 'exact' or (public_address is null and not point_is_exact))
);
create index places_point on public.places using gist (point);
create index places_town on public.places (lower(town), state);

-- PRIVATE location. Only people who run the seller account can read it.
create table public.private_places (
  place_id uuid primary key references public.places (id) on delete cascade,
  address text not null check (length(address) <= 300),
  updated_at timestamptz not null default now()
);

create table public.towns (
  id bigint generated always as identity primary key,
  name text not null,
  state char(2) not null,
  point extensions.geography (Point, 4326) not null,
  unique (name, state)
);
create index towns_lower_name on public.towns (lower(name), state);
create index towns_point on public.towns using gist (point);

create table public.zip_codes (
  code char(5) primary key,
  point extensions.geography (Point, 4326) not null
);

-- USDA records. Holds the contact used to verify a claim, so it is never public.
create table public.seeded_farms (
  source text not null,
  source_id text not null,
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  contact_email text,
  content_hash text not null,
  last_seen_at timestamptz not null default now(),
  primary key (source, source_id)
);
create index seeded_farms_seller on public.seeded_farms (seller_account_id);

-- Records that must never be imported again.
create table public.removed_farms (
  source text not null,
  source_id text not null,
  removed_at timestamptz not null default now(),
  primary key (source, source_id)
);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  status public.claim_status not null,
  code_hash text,
  code_expires_at timestamptz,
  attempts int not null default 0,
  evidence text not null default '' check (length(evidence) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One open claim per person per farm, and only one claim can ever win.
create unique index claims_one_open on public.claims (seller_account_id, profile_id) where status in ('code_sent', 'in_review');
create unique index claims_one_winner on public.claims (seller_account_id) where status = 'approved';

create table public.removal_requests (
  id uuid primary key default gen_random_uuid(),
  seller_account_id uuid not null references public.seller_accounts (id) on delete cascade,
  requester_email text not null,
  reason text not null default '' check (length(reason) <= 1000),
  status public.request_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per message to send. Saved in the same transaction as the change it is about.
create table public.notices (
  id uuid primary key default gen_random_uuid(),
  unique_key text not null unique,
  kind text not null,
  to_email text not null,
  data jsonb not null default '{}',
  status public.notice_status not null default 'pending',
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index notices_due on public.notices (next_attempt_at) where status = 'pending';

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  action text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.rate_events (
  key text not null,
  created_at timestamptz not null default now()
);
create index rate_events_key on public.rate_events (key, created_at);

create table public.job_runs (
  name text primary key,
  last_started_at timestamptz,
  last_ok_at timestamptz,
  last_error text
);

-- Sign-in accounts waiting to be deleted from Supabase Auth.
create table public.auth_deletions (
  user_id uuid primary key,
  requested_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['profiles', 'seller_accounts', 'places', 'private_places', 'claims', 'removal_requests'] loop
    execute format('create trigger touch before update on public.%I for each row execute function app.touch_updated_at()', t);
  end loop;
end $$;
