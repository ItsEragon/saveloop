-- Beta admission is managed by privileged project tooling, never by app roles.
create table public.beta_admissions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  admitted_at timestamptz not null default statement_timestamp(),
  revoked_at timestamptz,
  check (revoked_at is null or revoked_at >= admitted_at)
);

alter table public.beta_admissions enable row level security;
revoke all on table public.beta_admissions from public, anon, authenticated;
grant select on table public.beta_admissions to authenticated;

create policy "Users can read their own admission"
  on public.beta_admissions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Invoker function: the caller's RLS on beta_admissions limits this to their own row.
create function public.is_admitted()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.beta_admissions
    where user_id = (select auth.uid())
      and revoked_at is null
  );
$$;

revoke all on function public.is_admitted() from public, anon, authenticated;
grant execute on function public.is_admitted() to authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.admission_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  action text not null check (action in ('approved', 'revoked', 'reapproved')),
  occurred_at timestamptz not null default statement_timestamp(),
  db_role text not null default current_user
);

alter table private.admission_events enable row level security;
revoke all on table private.admission_events from public, anon, authenticated;

create function private.record_admission_event()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into private.admission_events (user_id, action)
    values (new.user_id, 'approved');
  elsif old.revoked_at is null and new.revoked_at is not null then
    insert into private.admission_events (user_id, action)
    values (new.user_id, 'revoked');
  elsif old.revoked_at is not null and new.revoked_at is null then
    insert into private.admission_events (user_id, action)
    values (new.user_id, 'reapproved');
  end if;
  return new;
end;
$$;

revoke all on function private.record_admission_event() from public, anon, authenticated;

create trigger admission_audit
  after insert or update of revoked_at on public.beta_admissions
  for each row execute function private.record_admission_event();

grant select on table public.profiles, public.challenges, public.savings_entries
  to authenticated;

create policy "Admitted users can read their profile"
  on public.profiles
  for select
  to authenticated
  using (
    (select auth.uid()) = id
    and (select public.is_admitted())
  );

create policy "Admitted users can read their challenges"
  on public.challenges
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select public.is_admitted())
  );

create policy "Admitted users can read their savings entries"
  on public.savings_entries
  for select
  to authenticated
  using (
    (select public.is_admitted())
    and exists (
      select 1
      from public.challenges c
      where c.id = savings_entries.challenge_id
        and c.user_id = (select auth.uid())
    )
  );
