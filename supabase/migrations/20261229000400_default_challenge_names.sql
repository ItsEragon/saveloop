-- Default template names no longer repeat "Challenge".
update public.challenges
set name = case template_key
  when 'starter_30' then '30-Day Savings'
  when 'builder_60' then '60-Day Savings'
  when 'stretch_90' then '90-Day Savings'
  when 'standard' then '365-Day Savings'
  else name
end
where name = case template_key
  when 'starter_30' then '30-Day Savings Challenge'
  when 'builder_60' then '60-Day Savings Challenge'
  when 'stretch_90' then '90-Day Savings Challenge'
  when 'standard' then '365-Day Savings Challenge'
  else null
end;

create or replace function public.extend_challenge(
  p_challenge_id uuid,
  p_expected_revision bigint
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_challenge public.challenges%rowtype;
  v_next_key text;
  v_next_slots integer;
  v_current_default text;
  v_next_default text;
  v_new_name text;
  v_today date;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;
  if p_challenge_id is null or p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'Invalid extension request' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(hashtext(v_user_id::text)::bigint);
  select * into v_challenge
  from public.challenges
  where id = p_challenge_id and user_id = v_user_id
  for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_challenge.revision <> p_expected_revision then
    return jsonb_build_object('status', 'conflict', 'challenge_revision', v_challenge.revision);
  end if;

  v_next_key := case v_challenge.template_key
    when 'starter_30' then 'builder_60'
    when 'builder_60' then 'stretch_90'
    when 'stretch_90' then 'standard'
    else null
  end;
  if v_next_key is null then
    return jsonb_build_object('status', 'not_extendable');
  end if;
  if v_challenge.archived_at is not null then
    return jsonb_build_object('status', 'archived');
  end if;
  v_today := (statement_timestamp() at time zone v_challenge.timezone)::date;
  if v_today > v_challenge.end_date then
    return jsonb_build_object('status', 'expired');
  end if;

  v_next_slots := case v_next_key
    when 'builder_60' then 60
    when 'stretch_90' then 90
    when 'standard' then 365
  end;
  v_current_default := case v_challenge.template_key
    when 'starter_30' then '30-Day Savings'
    when 'builder_60' then '60-Day Savings'
    when 'stretch_90' then '90-Day Savings'
    when 'standard' then '365-Day Savings'
  end;
  v_next_default := case v_next_key
    when 'builder_60' then '60-Day Savings'
    when 'stretch_90' then '90-Day Savings'
    when 'standard' then '365-Day Savings'
  end;
  v_new_name := case
    when v_challenge.name = v_current_default then v_next_default
    else v_challenge.name
  end;

  perform pg_catalog.set_config('saveloop.extend_challenge', 'on', true);
  update public.challenges
  set template_key = v_next_key,
      slot_count = v_next_slots,
      end_date = v_challenge.start_date + (v_next_slots - 1),
      name = v_new_name,
      revision = v_challenge.revision + 1
  where id = v_challenge.id
  returning * into v_challenge;
  perform pg_catalog.set_config('saveloop.extend_challenge', '', true);

  return jsonb_build_object(
    'status', 'extended',
    'id', v_challenge.id,
    'name', v_challenge.name,
    'template_key', v_challenge.template_key,
    'slot_count', v_challenge.slot_count,
    'end_date', v_challenge.end_date,
    'revision', v_challenge.revision
  );
end;
$$;

revoke all on function public.extend_challenge(uuid, bigint) from public, anon, authenticated;
grant execute on function public.extend_challenge(uuid, bigint) to authenticated;
