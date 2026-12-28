-- Local stand-ins only. Supabase owns the real auth schema and roles.
create schema auth;
create table auth.users (id uuid primary key);
-- Simulate permissive defaults so the migration must revoke them explicitly.
alter default privileges in schema public grant all on tables to anon, authenticated;
