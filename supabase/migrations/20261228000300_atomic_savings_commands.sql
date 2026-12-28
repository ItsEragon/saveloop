-- Narrow write commands. Direct table writes remain revoked.
create function public.create_initial_challenge(
  p_name text,
  p_currency text,
  p_timezone text,
  p_start_date date,
  p_origin_key text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_origin_key text := btrim(coalesce(p_origin_key, ''));
  v_challenge public.challenges%rowtype;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;

  if char_length(v_name) not between 1 and 80 then
    raise exception 'Invalid challenge name' using errcode = '22023';
  end if;
  if p_currency is null or p_currency not in ('INR', 'USD', 'EUR', 'GBP') then
    raise exception 'Unsupported currency' using errcode = '22023';
  end if;
  if p_start_date is null or not isfinite(p_start_date) then
    raise exception 'Invalid start date' using errcode = '22023';
  end if;
  if char_length(v_origin_key) not between 1 and 100 then
    raise exception 'Invalid origin key' using errcode = '22023';
  end if;

  insert into public.challenges (
    user_id, name, template_key, template_version, currency, currency_exponent,
    timezone, start_date, end_date, minimum_amount_minor, increment_minor,
    slot_count, origin_key
  ) values (
    v_user_id, v_name, 'standard', 1, p_currency, 2, p_timezone,
    p_start_date, p_start_date + 364, 100, 100, 365, v_origin_key
  )
  on conflict (user_id, origin_key) do nothing
  returning * into v_challenge;

  if not found then
    select * into v_challenge
    from public.challenges
    where user_id = v_user_id and origin_key = v_origin_key;
    if not found then
      raise exception 'Challenge creation conflict' using errcode = '40001';
    end if;
  else
    insert into public.profiles (id, preferred_currency, timezone)
    values (v_user_id, p_currency, p_timezone)
    on conflict (id) do update
      set preferred_currency = excluded.preferred_currency,
          timezone = excluded.timezone;
  end if;

  return jsonb_build_object(
    'id', v_challenge.id,
    'name', v_challenge.name,
    'currency', v_challenge.currency,
    'currency_exponent', v_challenge.currency_exponent,
    'timezone', v_challenge.timezone,
    'start_date', v_challenge.start_date,
    'end_date', v_challenge.end_date,
    'minimum_amount_minor', v_challenge.minimum_amount_minor,
    'increment_minor', v_challenge.increment_minor,
    'slot_count', v_challenge.slot_count,
    'revision', v_challenge.revision,
    'archived_at', v_challenge.archived_at,
    'created_at', v_challenge.created_at
  );
end;
$$;

create function public.record_savings_entry(
  p_challenge_id uuid,
  p_slot_number integer,
  p_expected_revision bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_challenge public.challenges%rowtype;
  v_entry public.savings_entries%rowtype;
  v_saved_on date;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;
  if p_challenge_id is null or p_slot_number is null or p_expected_revision is null
    or p_expected_revision < 0 then
    raise exception 'Invalid input' using errcode = '22023';
  end if;

  -- One lock per challenge serializes saves and undos without blocking other tenants.
  select * into v_challenge
  from public.challenges
  where id = p_challenge_id and user_id = v_user_id
  for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if p_slot_number < 1 or p_slot_number > v_challenge.slot_count then
    raise exception 'Invalid slot' using errcode = '22023';
  end if;

  select * into v_entry
  from public.savings_entries
  where challenge_id = v_challenge.id and slot_number = p_slot_number;
  if found then
    return jsonb_build_object(
      'status', 'already_recorded',
      'challenge_revision', v_challenge.revision,
      'entry', jsonb_build_object(
        'id', v_entry.id,
        'challenge_id', v_entry.challenge_id,
        'slot_number', v_entry.slot_number,
        'amount_minor', v_entry.amount_minor,
        'saved_on', v_entry.saved_on,
        'created_at', v_entry.created_at
      )
    );
  end if;

  if v_challenge.revision <> p_expected_revision then
    return jsonb_build_object('status', 'conflict', 'challenge_revision', v_challenge.revision);
  end if;
  if v_challenge.archived_at is not null then
    return jsonb_build_object('status', 'archived', 'challenge_revision', v_challenge.revision);
  end if;

  v_saved_on := (clock_timestamp() at time zone v_challenge.timezone)::date;
  if v_saved_on < v_challenge.start_date then
    return jsonb_build_object('status', 'not_started', 'challenge_revision', v_challenge.revision);
  end if;

  insert into public.savings_entries (challenge_id, slot_number)
  values (v_challenge.id, p_slot_number)
  returning * into v_entry;

  update public.challenges
  set revision = revision + 1
  where id = v_challenge.id
  returning * into v_challenge;

  return jsonb_build_object(
    'status', 'recorded',
    'challenge_revision', v_challenge.revision,
    'entry', jsonb_build_object(
      'id', v_entry.id,
      'challenge_id', v_entry.challenge_id,
      'slot_number', v_entry.slot_number,
      'amount_minor', v_entry.amount_minor,
      'saved_on', v_entry.saved_on,
      'created_at', v_entry.created_at
    )
  );
end;
$$;

create function public.undo_savings_entry(
  p_challenge_id uuid,
  p_entry_id uuid,
  p_expected_revision bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_challenge public.challenges%rowtype;
  v_entry public.savings_entries%rowtype;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;
  if p_challenge_id is null or p_entry_id is null or p_expected_revision is null
    or p_expected_revision < 0 then
    raise exception 'Invalid input' using errcode = '22023';
  end if;

  select * into v_challenge
  from public.challenges
  where id = p_challenge_id and user_id = v_user_id
  for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  select * into v_entry
  from public.savings_entries
  where id = p_entry_id and challenge_id = v_challenge.id;
  if not found then
    return jsonb_build_object('status', 'already_undone', 'challenge_revision', v_challenge.revision);
  end if;

  if v_challenge.revision <> p_expected_revision then
    return jsonb_build_object('status', 'conflict', 'challenge_revision', v_challenge.revision);
  end if;

  delete from public.savings_entries
  where id = v_entry.id and challenge_id = v_challenge.id;
  if not found then
    return jsonb_build_object('status', 'already_undone', 'challenge_revision', v_challenge.revision);
  end if;

  update public.challenges
  set revision = revision + 1
  where id = v_challenge.id
  returning * into v_challenge;

  return jsonb_build_object(
    'status', 'undone',
    'challenge_revision', v_challenge.revision,
    'entry_id', v_entry.id,
    'slot_number', v_entry.slot_number,
    'amount_minor', v_entry.amount_minor,
    'saved_on', v_entry.saved_on
  );
end;
$$;

revoke all on function public.create_initial_challenge(text, text, text, date, text)
  from public, anon, authenticated;
revoke all on function public.record_savings_entry(uuid, integer, bigint)
  from public, anon, authenticated;
revoke all on function public.undo_savings_entry(uuid, uuid, bigint)
  from public, anon, authenticated;

grant execute on function public.create_initial_challenge(text, text, text, date, text)
  to authenticated;
grant execute on function public.record_savings_entry(uuid, integer, bigint)
  to authenticated;
grant execute on function public.undo_savings_entry(uuid, uuid, bigint)
  to authenticated;
