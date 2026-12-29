-- Local stand-ins only. Supabase owns the real auth schema and roles.
create schema auth;
create table auth.users (
  id uuid primary key,
  last_sign_in_at timestamptz,
  created_at timestamptz default statement_timestamp()
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
-- Supabase grants these minimal Auth helper privileges to API roles.
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
-- Simulate permissive defaults so the migration must revoke them explicitly.
alter default privileges in schema public grant all on tables to anon, authenticated;
