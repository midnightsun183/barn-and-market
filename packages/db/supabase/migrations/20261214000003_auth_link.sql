-- Deleting a Supabase sign-in account also deletes its profile and memberships.
alter table public.profiles
  add constraint profiles_auth_user foreign key (id) references auth.users (id) on delete cascade;
