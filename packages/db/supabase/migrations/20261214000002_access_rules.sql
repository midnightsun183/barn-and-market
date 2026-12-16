-- Who can read what. Every table has RLS on. A table with no reader grant is server-only.

-- security definer: these look past RLS to answer one yes/no question, which also
-- keeps the memberships rule from calling itself.
create function app.is_member(seller uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.memberships m where m.seller_account_id = seller and m.profile_id = app.user_id()) $$;

create function app.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins a where a.profile_id = app.user_id()) $$;

revoke execute on all functions in schema app from public;
grant execute on all functions in schema app to app_reader, app_writer;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('create policy writer on public.%I to app_writer using (true) with check (true)', t);
  end loop;
end $$;

-- Public
grant select on public.seller_accounts, public.places, public.towns, public.zip_codes to app_reader;
create policy read_listed on public.seller_accounts for select to app_reader
  -- Named states, not "<> 'removed'": Postgres badly misjudges that when nearly every farm is unclaimed.
  using (status in ('unclaimed', 'claimed') or app.is_member(id) or app.is_admin());
-- You can see a place if you can see its farm: the rule above applies inside this subquery.
-- Don't turn it into a function. That runs once per farm and made search take a second.
create policy read_listed on public.places for select to app_reader
  using (exists (select 1 from public.seller_accounts s where s.id = seller_account_id));
create policy read_all on public.towns for select to app_reader using (true);
create policy read_all on public.zip_codes for select to app_reader using (true);

-- Own records
grant select on public.profiles, public.memberships, public.admins, public.private_places, public.claims to app_reader;
create policy read_own on public.profiles for select to app_reader using (id = app.user_id() or app.is_admin());
create policy read_own on public.memberships for select to app_reader
  using (profile_id = app.user_id() or app.is_member(seller_account_id) or app.is_admin());
create policy read_own on public.admins for select to app_reader using (profile_id = app.user_id());
create policy read_member on public.private_places for select to app_reader
  using (exists (select 1 from public.places p where p.id = place_id and app.is_member(p.seller_account_id)));
-- The code hash must not be readable by the person trying to guess the code.
revoke select on public.claims from app_reader;
grant select (id, seller_account_id, profile_id, status, evidence, attempts, created_at, updated_at) on public.claims to app_reader;
create policy read_own on public.claims for select to app_reader using (profile_id = app.user_id() or app.is_admin());

-- Admin only
grant select on public.removal_requests, public.audit_log, public.job_runs to app_reader;
grant select (id, kind, to_email, status, attempts, last_error, created_at) on public.notices to app_reader;
create policy read_admin on public.removal_requests for select to app_reader using (app.is_admin());
create policy read_admin on public.audit_log for select to app_reader using (app.is_admin());
create policy read_admin on public.notices for select to app_reader using (app.is_admin());
create policy read_admin on public.job_runs for select to app_reader using (app.is_admin());

-- Writer: only the actions Release 1 uses. No deletes unless listed.
grant select on all tables in schema public to app_writer;
grant insert, update on public.profiles, public.seller_accounts, public.places, public.private_places,
  public.seeded_farms, public.claims, public.removal_requests, public.notices, public.job_runs to app_writer;
grant insert on public.memberships, public.removed_farms, public.towns, public.zip_codes,
  public.audit_log, public.rate_events, public.auth_deletions to app_writer;
grant update on public.towns, public.zip_codes, public.removed_farms to app_writer;
grant delete on public.memberships, public.private_places, public.rate_events, public.auth_deletions, public.claims to app_writer;
grant usage on all sequences in schema public to app_writer;
