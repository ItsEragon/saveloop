-- Remove an empty initial challenge so setup can be corrected before any savings exist.
create function public.reset_empty_initial_challenge(
  p_challenge_id uuid,
  p_expected_revision bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_challenge public.challenges%rowtype;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;
  if p_challenge_id is null or p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'Invalid input' using errcode = '22023';
  end if;

  select * into v_challenge
  from public.challenges
  where id = p_challenge_id
    and user_id = v_user_id
    and origin_key = 'initial'
  for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_challenge.revision <> p_expected_revision then
    return jsonb_build_object('status', 'conflict', 'challenge_revision', v_challenge.revision);
  end if;
  if exists (
    select 1 from public.savings_entries where challenge_id = v_challenge.id
  ) then
    return jsonb_build_object('status', 'not_empty', 'challenge_revision', v_challenge.revision);
  end if;

  delete from public.challenges where id = v_challenge.id;
  return jsonb_build_object('status', 'reset');
end;
$$;

revoke all on function public.reset_empty_initial_challenge(uuid, bigint)
  from public, anon, authenticated;
grant execute on function public.reset_empty_initial_challenge(uuid, bigint)
  to authenticated;
