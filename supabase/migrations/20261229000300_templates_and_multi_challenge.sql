-- Phase 6: fixed challenge templates (30/60/90/365 days), multiple challenges,
-- one dashboard-active challenge, extension, and multi-challenge backup restore.

-- Profile stores the single dashboard-active challenge. Existing users get their latest challenge.
alter table public.profiles
  add column active_challenge_id uuid references public.challenges(id) on delete set null;
create index profiles_active_challenge on public.profiles (active_challenge_id);

update public.profiles p
set active_challenge_id = c.id
from (
  select distinct on (user_id) id, user_id
  from public.challenges
  order by user_id, created_at desc, id desc
) c
where c.user_id = p.id;

-- Fixed template terms. Existing standard 365-slot challenges remain valid.
alter table public.challenges
  drop constraint challenges_check,
  drop constraint challenges_slot_count_check,
  drop constraint challenges_template_key_check;

alter table public.challenges
  add constraint challenges_template_key_check check (
    template_key in ('starter_30', 'builder_60', 'stretch_90', 'standard')
  ),
  add constraint challenges_slot_count_check check (
    (template_key = 'starter_30' and slot_count = 30)
    or (template_key = 'builder_60' and slot_count = 60)
    or (template_key = 'stretch_90' and slot_count = 90)
    or (template_key = 'standard' and slot_count = 365)
  ),
  add constraint challenges_end_date_check check (
    isfinite(end_date) and end_date = start_date + (slot_count - 1)
  );

create or replace function public.guard_challenge_snapshot() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if (new.id, new.user_id, new.template_version, new.currency, new.currency_exponent,
      new.timezone, new.start_date, new.minimum_amount_minor, new.increment_minor,
      new.origin_key, new.created_at)
     is distinct from
     (old.id, old.user_id, old.template_version, old.currency, old.currency_exponent,
      old.timezone, old.start_date, old.minimum_amount_minor, old.increment_minor,
      old.origin_key, old.created_at) then
    raise exception 'Challenge snapshot is immutable' using errcode = '23514';
  end if;
  if current_setting('saveloop.extend_challenge', true) = 'on' then
    return new;
  end if;
  if (new.template_key, new.end_date, new.slot_count)
     is distinct from (old.template_key, old.end_date, old.slot_count) then
    raise exception 'Challenge snapshot is immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_challenge_snapshot() from public, anon, authenticated;

create function public.create_challenge(
  p_name text,
  p_currency text,
  p_timezone text,
  p_start_date date,
  p_template_key text,
  p_origin_key text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_origin_key text := nullif(btrim(coalesce(p_origin_key, '')), '');
  v_slot_count integer;
  v_challenge public.challenges%rowtype;
  v_existing public.challenges%rowtype;
  v_profile public.profiles%rowtype;
  v_active public.challenges%rowtype;
  v_active_entries bigint;
  v_blocking_until date;
  v_keep_active boolean := false;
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
  if v_origin_key is not null and char_length(v_origin_key) > 100 then
    raise exception 'Invalid origin key' using errcode = '22023';
  end if;
  v_slot_count := case p_template_key
    when 'starter_30' then 30
    when 'builder_60' then 60
    when 'stretch_90' then 90
    when 'standard' then 365
    else null
  end;
  if v_slot_count is null then
    raise exception 'Unsupported challenge template' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(hashtext(v_user_id::text)::bigint);

  if v_origin_key is not null then
    select * into v_existing
    from public.challenges
    where user_id = v_user_id and origin_key = v_origin_key;
    if found then
      return jsonb_build_object(
        'id', v_existing.id,
        'name', v_existing.name,
        'template_key', v_existing.template_key,
        'template_version', v_existing.template_version,
        'currency', v_existing.currency,
        'currency_exponent', v_existing.currency_exponent,
        'timezone', v_existing.timezone,
        'start_date', v_existing.start_date,
        'end_date', v_existing.end_date,
        'minimum_amount_minor', v_existing.minimum_amount_minor,
        'increment_minor', v_existing.increment_minor,
        'slot_count', v_existing.slot_count,
        'origin_key', v_existing.origin_key,
        'revision', v_existing.revision,
        'archived_at', v_existing.archived_at,
        'created_at', v_existing.created_at
      );
    end if;
  end if;

  -- A challenge can only start after every still-open challenge ends. Completed and past-due
  -- challenges do not block a new start; future-dated challenges can be scheduled in advance.
  select max(c.end_date) into v_blocking_until
  from public.challenges c
  where c.user_id = v_user_id
    and c.archived_at is null
    and c.end_date >= (statement_timestamp() at time zone c.timezone)::date
    and (
      select count(*)
      from public.savings_entries e
      where e.challenge_id = c.id
    ) < c.slot_count;
  if v_blocking_until is not null and p_start_date <= v_blocking_until then
    return jsonb_build_object('status', 'blocked', 'available_from', v_blocking_until + 1);
  end if;

  insert into public.challenges (
    user_id, name, template_key, template_version, currency, currency_exponent,
    timezone, start_date, end_date, minimum_amount_minor, increment_minor,
    slot_count, origin_key
  ) values (
    v_user_id, v_name, p_template_key, 1, p_currency, 2, p_timezone,
    p_start_date, p_start_date + (v_slot_count - 1), 100, 100, v_slot_count, v_origin_key
  )
  returning * into v_challenge;

  select * into v_profile from public.profiles where id = v_user_id for update;
  if v_profile.id is null then
    insert into public.profiles (id, preferred_currency, timezone, active_challenge_id)
    values (v_user_id, p_currency, p_timezone, v_challenge.id);
  else
    if v_profile.active_challenge_id is not null then
      select * into v_active
      from public.challenges
      where id = v_profile.active_challenge_id and user_id = v_user_id;
      if found then
        select count(*) into v_active_entries
        from public.savings_entries where challenge_id = v_active.id;
        if (statement_timestamp() at time zone v_active.timezone)::date <= v_active.end_date
          and v_active_entries < v_active.slot_count then
          v_keep_active := true;
        end if;
      end if;
    end if;
    update public.profiles
    set preferred_currency = p_currency,
        timezone = p_timezone,
        active_challenge_id = case when v_keep_active then active_challenge_id else v_challenge.id end
    where id = v_user_id;
  end if;

  return jsonb_build_object(
    'id', v_challenge.id,
    'name', v_challenge.name,
    'template_key', v_challenge.template_key,
    'template_version', v_challenge.template_version,
    'currency', v_challenge.currency,
    'currency_exponent', v_challenge.currency_exponent,
    'timezone', v_challenge.timezone,
    'start_date', v_challenge.start_date,
    'end_date', v_challenge.end_date,
    'minimum_amount_minor', v_challenge.minimum_amount_minor,
    'increment_minor', v_challenge.increment_minor,
    'slot_count', v_challenge.slot_count,
    'origin_key', v_challenge.origin_key,
    'revision', v_challenge.revision,
    'archived_at', v_challenge.archived_at,
    'created_at', v_challenge.created_at
  );
end;
$$;

create function public.set_active_challenge(p_challenge_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;
  if p_challenge_id is null then
    raise exception 'Invalid challenge' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(hashtext(v_user_id::text)::bigint);
  insert into public.profiles (id, preferred_currency, timezone, active_challenge_id)
  select v_user_id, c.currency, c.timezone, c.id
  from public.challenges c
  where c.id = p_challenge_id and c.user_id = v_user_id
  on conflict (id) do update
    set active_challenge_id = excluded.active_challenge_id;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  return jsonb_build_object('status', 'updated', 'challenge_id', p_challenge_id);
end;
$$;

create function public.extend_challenge(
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
    when 'starter_30' then '30-Day Savings Challenge'
    when 'builder_60' then '60-Day Savings Challenge'
    when 'stretch_90' then '90-Day Savings Challenge'
    when 'standard' then '365-Day Savings Challenge'
  end;
  v_next_default := case v_next_key
    when 'builder_60' then '60-Day Savings Challenge'
    when 'stretch_90' then '90-Day Savings Challenge'
    when 'standard' then '365-Day Savings Challenge'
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

create function public.delete_empty_challenge(p_challenge_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_challenge public.challenges%rowtype;
  v_was_active boolean := false;
  v_fallback uuid;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;
  if p_challenge_id is null then
    raise exception 'Invalid challenge' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(hashtext(v_user_id::text)::bigint);
  select * into v_challenge
  from public.challenges
  where id = p_challenge_id and user_id = v_user_id
  for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if exists (select 1 from public.savings_entries where challenge_id = v_challenge.id) then
    return jsonb_build_object('status', 'not_empty', 'challenge_revision', v_challenge.revision);
  end if;

  select exists (
    select 1 from public.profiles
    where id = v_user_id and active_challenge_id = v_challenge.id
  ) into v_was_active;

  delete from public.challenges where id = v_challenge.id;

  if v_was_active then
    select id into v_fallback
    from public.challenges
    where user_id = v_user_id
    order by created_at desc, id desc
    limit 1;
    update public.profiles
    set active_challenge_id = v_fallback
    where id = v_user_id;
  end if;

  return jsonb_build_object(
    'status', 'deleted',
    'active_challenge_id', (
      select active_challenge_id from public.profiles where id = v_user_id
    )
  );
end;
$$;

create or replace function public.restore_savings_backup(p_backup jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_version integer;
  v_challenges jsonb;
  v_challenge_json jsonb;
  v_entries_json jsonb;
  v_entry jsonb;
  v_profile_json jsonb;
  v_name text;
  v_origin_key text;
  v_template_key text;
  v_currency text;
  v_timezone text;
  v_start_date date;
  v_end_date date;
  v_slot_count integer;
  v_archived_at timestamptz;
  v_created_at timestamptz;
  v_display_name text;
  v_locale text;
  v_profile_currency text;
  v_profile_timezone text;
  v_entry_slot integer;
  v_seen_slots integer[];
  v_entry_saved_on date;
  v_entry_created_at timestamptz;
  v_entry_count integer;
  v_total_entries integer := 0;
  v_challenge_count integer;
  v_active_index integer;
  v_seen_initial boolean := false;
  v_challenge_ids uuid[] := array[]::uuid[];
  v_active_challenge_id uuid;
  v_default_currency text;
  v_default_timezone text;
  v_challenge public.challenges%rowtype;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;

  if p_backup is null or jsonb_typeof(p_backup) <> 'object'
    or p_backup->>'format' is distinct from 'saveloop-backup'
    or p_backup->>'version' not in ('1', '2') then
    raise exception 'Invalid backup format' using errcode = '22023';
  end if;
  v_version := (p_backup->>'version')::integer;

  if exists (select 1 from public.challenges where user_id = v_user_id) then
    return jsonb_build_object('status', 'not_empty');
  end if;

  v_challenges := p_backup->'challenges';
  if jsonb_typeof(v_challenges) <> 'array'
    or jsonb_array_length(v_challenges) < 1
    or jsonb_array_length(v_challenges) > 50 then
    raise exception 'Backup must contain between 1 and 50 challenges' using errcode = '22023';
  end if;
  v_challenge_count := jsonb_array_length(v_challenges);
  if v_version = 1 and v_challenge_count <> 1 then
    raise exception 'Version 1 backup must contain one challenge' using errcode = '22023';
  end if;

  if v_version = 1 then
    v_active_index := 0;
  else
    if p_backup->'active_challenge_index' is null
      or jsonb_typeof(p_backup->'active_challenge_index') <> 'number'
      or (p_backup->>'active_challenge_index') !~ '^(0|[1-9][0-9]*)$' then
      raise exception 'Invalid active challenge index' using errcode = '22023';
    end if;
    v_active_index := (p_backup->>'active_challenge_index')::integer;
    if v_active_index < 0 or v_active_index >= v_challenge_count then
      raise exception 'Invalid active challenge index' using errcode = '22023';
    end if;
  end if;

  v_profile_json := p_backup->'profile';
  if v_profile_json is not null and jsonb_typeof(v_profile_json) not in ('object', 'null') then
    raise exception 'Invalid profile data' using errcode = '22023';
  end if;
  if v_profile_json is not null and jsonb_typeof(v_profile_json) = 'object' then
    if v_profile_json ? 'display_name'
      and jsonb_typeof(v_profile_json->'display_name') not in ('string', 'null') then
      raise exception 'Invalid profile display name' using errcode = '22023';
    end if;
    if v_profile_json ? 'locale'
      and jsonb_typeof(v_profile_json->'locale') not in ('string', 'null') then
      raise exception 'Invalid profile locale' using errcode = '22023';
    end if;
    if v_profile_json ? 'preferred_currency'
      and jsonb_typeof(v_profile_json->'preferred_currency') not in ('string', 'null') then
      raise exception 'Invalid profile currency' using errcode = '22023';
    end if;
    if v_profile_json ? 'timezone'
      and jsonb_typeof(v_profile_json->'timezone') not in ('string', 'null') then
      raise exception 'Invalid profile timezone' using errcode = '22023';
    end if;
    v_display_name := nullif(btrim(coalesce(v_profile_json->>'display_name', '')), '');
    v_locale := nullif(btrim(coalesce(v_profile_json->>'locale', '')), '');
    v_profile_currency := nullif(v_profile_json->>'preferred_currency', '');
    v_profile_timezone := nullif(btrim(coalesce(v_profile_json->>'timezone', '')), '');
  end if;
  if v_display_name is not null and char_length(v_display_name) > 100 then
    raise exception 'Profile display name is too long' using errcode = '22023';
  end if;
  if v_locale is not null and char_length(v_locale) > 35 then
    raise exception 'Profile locale is too long' using errcode = '22023';
  end if;
  if v_profile_currency is not null and v_profile_currency not in ('INR', 'USD', 'EUR', 'GBP') then
    raise exception 'Unsupported profile currency' using errcode = '22023';
  end if;
  if v_profile_timezone is not null and not exists (
    select 1 from pg_catalog.pg_timezone_names
    where name = v_profile_timezone and (name = 'UTC' or name like '%/%')
      and name not like 'posix/%' and name not like 'right/%'
  ) then
    raise exception 'Invalid profile timezone' using errcode = '22023';
  end if;

  begin
    for v_challenge_json in select value from jsonb_array_elements(v_challenges) loop
      if jsonb_typeof(v_challenge_json) <> 'object' then
        raise exception 'Invalid challenge data' using errcode = '22023';
      end if;

      v_name := btrim(coalesce(v_challenge_json->>'name', ''));
      if char_length(v_name) not between 1 and 80 then
        raise exception 'Invalid challenge name' using errcode = '22023';
      end if;
      v_template_key := v_challenge_json->>'template_key';
      v_slot_count := case v_template_key
        when 'starter_30' then 30
        when 'builder_60' then 60
        when 'stretch_90' then 90
        when 'standard' then 365
        else null
      end;
      if v_slot_count is null or v_challenge_json->>'template_version' is distinct from '1' then
        raise exception 'Unsupported challenge template' using errcode = '22023';
      end if;
      if v_version = 1 and v_template_key <> 'standard' then
        raise exception 'Version 1 backup must contain a standard challenge' using errcode = '22023';
      end if;

      v_currency := v_challenge_json->>'currency';
      if v_currency is null or v_currency not in ('INR', 'USD', 'EUR', 'GBP') then
        raise exception 'Unsupported currency' using errcode = '22023';
      end if;
      if v_challenge_json->>'currency_exponent' is distinct from '2'
        or v_challenge_json->>'minimum_amount_minor' is distinct from '100'
        or v_challenge_json->>'increment_minor' is distinct from '100'
        or v_challenge_json->>'slot_count' is distinct from v_slot_count::text then
        raise exception 'Unsupported challenge terms' using errcode = '22023';
      end if;

      v_timezone := v_challenge_json->>'timezone';
      if v_timezone is null or not exists (
        select 1 from pg_catalog.pg_timezone_names
        where name = v_timezone and (name = 'UTC' or name like '%/%')
          and name not like 'posix/%' and name not like 'right/%'
      ) then
        raise exception 'Invalid time zone' using errcode = '22023';
      end if;

      if coalesce(v_challenge_json->>'start_date', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        or coalesce(v_challenge_json->>'end_date', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        raise exception 'Invalid challenge dates' using errcode = '22023';
      end if;
      v_start_date := (v_challenge_json->>'start_date')::date;
      v_end_date := (v_challenge_json->>'end_date')::date;
      if not isfinite(v_start_date) or not isfinite(v_end_date)
        or v_end_date <> v_start_date + (v_slot_count - 1) then
        raise exception 'Invalid challenge dates' using errcode = '22023';
      end if;

      v_origin_key := nullif(btrim(coalesce(v_challenge_json->>'origin_key', '')), '');
      if v_version = 1 and v_origin_key is distinct from 'initial' then
        raise exception 'Version 1 backup must contain the initial challenge' using errcode = '22023';
      end if;
      if v_origin_key is not null and v_origin_key <> 'initial' then
        raise exception 'Unsupported challenge origin' using errcode = '22023';
      end if;
      if v_origin_key = 'initial' then
        if v_seen_initial then
          raise exception 'Duplicate initial challenge' using errcode = '22023';
        end if;
        v_seen_initial := true;
      end if;

      if coalesce(v_challenge_json->>'created_at', '')
        !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$' then
        raise exception 'Invalid challenge timestamp' using errcode = '22023';
      end if;
      v_created_at := (v_challenge_json->>'created_at')::timestamptz;
      if v_created_at > statement_timestamp() then
        raise exception 'Invalid challenge timestamp' using errcode = '22023';
      end if;
      if v_challenge_json->'archived_at' is not null
        and jsonb_typeof(v_challenge_json->'archived_at') <> 'null' then
        if jsonb_typeof(v_challenge_json->'archived_at') <> 'string'
          or (v_challenge_json->>'archived_at')
            !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$' then
          raise exception 'Invalid archive timestamp' using errcode = '22023';
        end if;
        v_archived_at := (v_challenge_json->>'archived_at')::timestamptz;
        if v_archived_at > statement_timestamp() then
          raise exception 'Invalid archive timestamp' using errcode = '22023';
        end if;
      end if;

      if jsonb_typeof(v_challenge_json->'entries') <> 'array'
        or jsonb_array_length(v_challenge_json->'entries') > v_slot_count then
        raise exception 'Invalid entries data' using errcode = '22023';
      end if;
      v_entries_json := v_challenge_json->'entries';
      v_entry_count := jsonb_array_length(v_entries_json);

      insert into public.challenges (
        user_id, name, template_key, template_version, currency, currency_exponent,
        timezone, start_date, end_date, minimum_amount_minor, increment_minor,
        slot_count, origin_key, revision, archived_at, created_at
      ) values (
        v_user_id, v_name, v_template_key, 1, v_currency, 2, v_timezone,
        v_start_date, v_end_date, 100, 100, v_slot_count, v_origin_key, v_entry_count,
        v_archived_at, v_created_at
      )
      returning * into v_challenge;
      v_challenge_ids := array_append(v_challenge_ids, v_challenge.id);

      perform pg_catalog.set_config('saveloop.restore_entry', 'on', true);
      v_seen_slots := array[]::integer[];
      for v_entry in select value from jsonb_array_elements(v_entries_json) loop
        if jsonb_typeof(v_entry) <> 'object' then
          raise exception 'Invalid entry data' using errcode = '22023';
        end if;
        if coalesce(v_entry->>'slot_number', '') !~ '^(0|[1-9][0-9]*)$' then
          raise exception 'Invalid entry slot' using errcode = '22023';
        end if;
        v_entry_slot := (v_entry->>'slot_number')::integer;
        if v_entry_slot < 1 or v_entry_slot > v_slot_count
          or v_entry_slot = any(v_seen_slots) then
          raise exception 'Invalid or duplicate entry slot' using errcode = '22023';
        end if;
        v_seen_slots := array_append(v_seen_slots, v_entry_slot);
        if v_entry->>'amount_minor' is distinct from ((100 + (v_entry_slot - 1) * 100)::text) then
          raise exception 'Invalid entry amount' using errcode = '22023';
        end if;
        if coalesce(v_entry->>'saved_on', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
          raise exception 'Invalid entry date' using errcode = '22023';
        end if;
        v_entry_saved_on := (v_entry->>'saved_on')::date;
        if coalesce(v_entry->>'created_at', '')
          !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$' then
          raise exception 'Invalid entry timestamp' using errcode = '22023';
        end if;
        v_entry_created_at := (v_entry->>'created_at')::timestamptz;
        if v_entry_created_at > statement_timestamp()
          or v_entry_saved_on <> (v_entry_created_at at time zone v_timezone)::date
          or v_entry_saved_on < v_start_date then
          raise exception 'Invalid entry date' using errcode = '22023';
        end if;

        insert into public.savings_entries (
          challenge_id, slot_number, amount_minor, saved_on, created_at
        ) values (
          v_challenge.id, v_entry_slot, 100 + (v_entry_slot - 1) * 100,
          v_entry_saved_on, v_entry_created_at
        );
      end loop;
      perform pg_catalog.set_config('saveloop.restore_entry', '', true);
      v_total_entries := v_total_entries + v_entry_count;
    end loop;

    v_active_challenge_id := v_challenge_ids[v_active_index + 1];
    select currency, timezone into v_default_currency, v_default_timezone
    from public.challenges where id = v_active_challenge_id;

    insert into public.profiles (
      id, display_name, preferred_currency, timezone, locale, active_challenge_id
    ) values (
      v_user_id, v_display_name,
      coalesce(v_profile_currency, v_default_currency),
      coalesce(v_profile_timezone, v_default_timezone),
      v_locale, v_active_challenge_id
    )
    on conflict (id) do update
      set display_name = excluded.display_name,
          preferred_currency = excluded.preferred_currency,
          timezone = excluded.timezone,
          locale = excluded.locale,
          active_challenge_id = excluded.active_challenge_id;

    return jsonb_build_object(
      'status', 'restored',
      'challenge_id', v_active_challenge_id,
      'challenges', v_challenge_count,
      'entries', v_total_entries
    );
  exception when unique_violation then
    perform pg_catalog.set_config('saveloop.restore_entry', '', true);
    return jsonb_build_object('status', 'conflict');
  end;
end;
$$;

revoke all on function public.create_challenge(text, text, text, date, text, text) from public, anon, authenticated;
revoke all on function public.set_active_challenge(uuid) from public, anon, authenticated;
revoke all on function public.extend_challenge(uuid, bigint) from public, anon, authenticated;
revoke all on function public.delete_empty_challenge(uuid) from public, anon, authenticated;
revoke all on function public.restore_savings_backup(jsonb) from public, anon, authenticated;
grant execute on function public.create_challenge(text, text, text, date, text, text) to authenticated;
grant execute on function public.set_active_challenge(uuid) to authenticated;
grant execute on function public.extend_challenge(uuid, bigint) to authenticated;
grant execute on function public.delete_empty_challenge(uuid) to authenticated;
grant execute on function public.restore_savings_backup(jsonb) to authenticated;
