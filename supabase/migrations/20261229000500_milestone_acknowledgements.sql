-- Persistent milestone celebrations: users may read and acknowledge their own earned milestones.
create table public.milestone_acknowledgements (
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  milestone_key text not null check (char_length(milestone_key) between 1 and 40),
  acknowledged_at timestamptz not null default statement_timestamp(),
  primary key (challenge_id, milestone_key)
);

alter table public.milestone_acknowledgements enable row level security;
revoke all on table public.milestone_acknowledgements from public, anon, authenticated;
grant select on table public.milestone_acknowledgements to authenticated;

create policy "Users can read their own milestone acknowledgements"
  on public.milestone_acknowledgements
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select public.is_admitted())
  );

create function public.acknowledge_milestones(
  p_challenge_id uuid,
  p_milestone_keys text[]
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_inserted integer := 0;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;

  if p_challenge_id is null
    or p_milestone_keys is null
    or coalesce(array_length(p_milestone_keys, 1), 0) not between 1 and 20 then
    raise exception 'Invalid milestone acknowledgement' using errcode = '22023';
  end if;
  if exists (
    select 1
    from unnest(p_milestone_keys) as item(key)
    where item.key is null or char_length(item.key) not between 1 and 40
  ) then
    raise exception 'Invalid milestone acknowledgement' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.challenges
    where id = p_challenge_id and user_id = v_user_id
  ) then
    return jsonb_build_object('status', 'not_found');
  end if;

  insert into public.milestone_acknowledgements (user_id, challenge_id, milestone_key)
  select distinct v_user_id, p_challenge_id, item.key
  from unnest(p_milestone_keys) as item(key)
  on conflict (challenge_id, milestone_key) do nothing;
  get diagnostics v_inserted = row_count;

  return jsonb_build_object('status', 'acknowledged', 'count', v_inserted);
end;
$$;

revoke all on function public.acknowledge_milestones(uuid, text[]) from public, anon, authenticated;
grant execute on function public.acknowledge_milestones(uuid, text[]) to authenticated;
