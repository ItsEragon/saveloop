-- Phase 6: versioned backup restore and account deletion lifecycle.
-- Restore writes happen only through restore_savings_backup; direct table grants stay revoked.
-- Deletion requests are private, cancellable for 30 days, and purged by a scheduled database job.

create or replace function public.guard_savings_entry() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  parent public.challenges%rowtype;
  expected bigint;
begin
  if tg_op = 'UPDATE' then
    raise exception 'Entries are immutable' using errcode = '23514';
  end if;

  -- Serialize with changes to the parent, including archive operations.
  select * into parent from public.challenges where id = new.challenge_id for update;
  if not found then
    raise exception 'Missing challenge' using errcode = '23503';
  end if;

  if current_setting('saveloop.restore_entry', true) = 'on' then
    if new.created_at is null or new.created_at > statement_timestamp() then
      raise exception 'Invalid restored entry timestamp' using errcode = '23514';
    end if;
    new.saved_on := (new.created_at at time zone parent.timezone)::date;
    if new.saved_on < parent.start_date then
      raise exception 'Restored entry is before the challenge start' using errcode = '23514';
    end if;
  else
    new.created_at := clock_timestamp();
    new.saved_on := (new.created_at at time zone parent.timezone)::date;
    if parent.archived_at is not null or new.saved_on < parent.start_date then
      raise exception 'Challenge is archived or has not started' using errcode = '23514';
    end if;
  end if;
  -- No end-date cutoff. Late completion is valid.
  if new.slot_number not between 1 and parent.slot_count then
    raise exception 'Slot outside challenge' using errcode = '23514';
  end if;
  expected := parent.minimum_amount_minor + (new.slot_number - 1) * parent.increment_minor;
  if new.amount_minor is not null and new.amount_minor <> expected then
    raise exception 'Incorrect amount for slot' using errcode = '23514';
  end if;
  new.amount_minor := expected;
  return new;
end;
$$;

revoke execute on function public.guard_savings_entry() from public, anon, authenticated;

create function public.restore_savings_backup(p_backup jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_challenge_json jsonb;
  v_entries_json jsonb;
  v_profile_json jsonb;
  v_name text;
  v_currency text;
  v_timezone text;
  v_start_date date;
  v_end_date date;
  v_archived_at timestamptz;
  v_created_at timestamptz;
  v_display_name text;
  v_locale text;
  v_entry jsonb;
  v_slot integer;
  v_seen_slots integer[] := array[]::integer[];
  v_entry_saved_on date;
  v_entry_created_at timestamptz;
  v_entry_count integer := 0;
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
    or p_backup->>'version' is distinct from '1' then
    raise exception 'Invalid backup format' using errcode = '22023';
  end if;

  if exists (select 1 from public.challenges where user_id = v_user_id) then
    return jsonb_build_object('status', 'not_empty');
  end if;

  if jsonb_typeof(p_backup->'challenges') <> 'array'
    or jsonb_array_length(p_backup->'challenges') <> 1 then
    raise exception 'Backup must contain one challenge' using errcode = '22023';
  end if;

  v_challenge_json := p_backup->'challenges'->0;
  if jsonb_typeof(v_challenge_json) <> 'object' then
    raise exception 'Invalid challenge data' using errcode = '22023';
  end if;

  v_name := btrim(coalesce(v_challenge_json->>'name', ''));
  if char_length(v_name) not between 1 and 80 then
    raise exception 'Invalid challenge name' using errcode = '22023';
  end if;
  if v_challenge_json->>'template_key' is distinct from 'standard'
    or v_challenge_json->>'template_version' is distinct from '1' then
    raise exception 'Unsupported challenge template' using errcode = '22023';
  end if;
  v_currency := v_challenge_json->>'currency';
  if v_currency is null or v_currency not in ('INR', 'USD', 'EUR', 'GBP') then
    raise exception 'Unsupported currency' using errcode = '22023';
  end if;
  if v_challenge_json->>'currency_exponent' is distinct from '2'
    or v_challenge_json->>'minimum_amount_minor' is distinct from '100'
    or v_challenge_json->>'increment_minor' is distinct from '100'
    or v_challenge_json->>'slot_count' is distinct from '365' then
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
    or v_end_date <> v_start_date + 364 then
    raise exception 'Invalid challenge dates' using errcode = '22023';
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
  if v_challenge_json->>'origin_key' is distinct from 'initial' then
    raise exception 'Backup must contain the initial challenge' using errcode = '22023';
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
    v_display_name := nullif(btrim(coalesce(v_profile_json->>'display_name', '')), '');
    v_locale := nullif(btrim(coalesce(v_profile_json->>'locale', '')), '');
  end if;
  if v_display_name is not null and char_length(v_display_name) > 100 then
    raise exception 'Profile display name is too long' using errcode = '22023';
  end if;
  if v_locale is not null and char_length(v_locale) > 35 then
    raise exception 'Profile locale is too long' using errcode = '22023';
  end if;

  if jsonb_typeof(v_challenge_json->'entries') <> 'array'
    or jsonb_array_length(v_challenge_json->'entries') > 365 then
    raise exception 'Invalid entries data' using errcode = '22023';
  end if;
  v_entries_json := v_challenge_json->'entries';
  v_entry_count := jsonb_array_length(v_entries_json);

  begin
    insert into public.challenges (
      user_id, name, template_key, template_version, currency, currency_exponent,
      timezone, start_date, end_date, minimum_amount_minor, increment_minor,
      slot_count, origin_key, revision, archived_at, created_at
    ) values (
      v_user_id, v_name, 'standard', 1, v_currency, 2, v_timezone,
      v_start_date, v_end_date, 100, 100, 365, 'initial', v_entry_count,
      v_archived_at, v_created_at
    )
    returning * into v_challenge;

    perform pg_catalog.set_config('saveloop.restore_entry', 'on', true);
    for v_entry in select value from jsonb_array_elements(v_entries_json) loop
      if jsonb_typeof(v_entry) <> 'object' then
        raise exception 'Invalid entry data' using errcode = '22023';
      end if;
      if coalesce(v_entry->>'slot_number', '') !~ '^(0|[1-9][0-9]*)$' then
        raise exception 'Invalid entry slot' using errcode = '22023';
      end if;
      v_slot := (v_entry->>'slot_number')::integer;
      if v_slot < 1 or v_slot > 365 or v_slot = any(v_seen_slots) then
        raise exception 'Invalid or duplicate entry slot' using errcode = '22023';
      end if;
      v_seen_slots := array_append(v_seen_slots, v_slot);
      if v_entry->>'amount_minor' is distinct from ((100 + (v_slot - 1) * 100)::text) then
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
        v_challenge.id, v_slot, 100 + (v_slot - 1) * 100, v_entry_saved_on, v_entry_created_at
      );
    end loop;
    perform pg_catalog.set_config('saveloop.restore_entry', '', true);

    insert into public.profiles (id, display_name, preferred_currency, timezone, locale)
    values (v_user_id, v_display_name, v_currency, v_timezone, v_locale)
    on conflict (id) do update
      set display_name = excluded.display_name,
          preferred_currency = excluded.preferred_currency,
          timezone = excluded.timezone,
          locale = excluded.locale;

    return jsonb_build_object(
      'status', 'restored',
      'challenge_id', v_challenge.id,
      'entries', v_entry_count
    );
  exception when unique_violation then
    perform pg_catalog.set_config('saveloop.restore_entry', '', true);
    return jsonb_build_object('status', 'conflict');
  end;
end;
$$;

create table private.account_deletion_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  requested_at timestamptz not null default statement_timestamp(),
  purge_after timestamptz not null,
  check (purge_after >= requested_at + interval '30 days')
);

create index account_deletion_requests_due on private.account_deletion_requests (purge_after);
alter table private.account_deletion_requests enable row level security;
revoke all on table private.account_deletion_requests from public, anon, authenticated;

create table private.account_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  action text not null check (
    action in ('deletion_requested', 'deletion_cancelled', 'account_purged', 'inactive_pruned')
  ),
  occurred_at timestamptz not null default statement_timestamp(),
  db_role text not null default current_user
);

create index account_events_user on private.account_events (user_id, occurred_at desc);
alter table private.account_events enable row level security;
revoke all on table private.account_events from public, anon, authenticated;

create function public.request_account_deletion() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_request private.account_deletion_requests%rowtype;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;

  insert into private.account_deletion_requests (user_id, requested_at, purge_after)
  values (
    v_user_id,
    statement_timestamp(),
    statement_timestamp() + interval '30 days'
  )
  on conflict (user_id) do update
    set requested_at = excluded.requested_at,
        purge_after = excluded.purge_after
  returning * into v_request;

  insert into private.account_events (user_id, action)
  values (v_user_id, 'deletion_requested');

  return jsonb_build_object('status', 'scheduled', 'purge_after', v_request.purge_after);
end;
$$;

create function public.cancel_account_deletion() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_request private.account_deletion_requests%rowtype;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;

  delete from private.account_deletion_requests
  where user_id = v_user_id
  returning * into v_request;

  if found then
    insert into private.account_events (user_id, action)
    values (v_user_id, 'deletion_cancelled');
    return jsonb_build_object('status', 'cancelled', 'purge_after', v_request.purge_after);
  end if;
  return jsonb_build_object('status', 'none');
end;
$$;

create function public.get_account_deletion_status() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_purge_after timestamptz;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;

  select purge_after into v_purge_after
  from private.account_deletion_requests
  where user_id = v_user_id;

  if v_purge_after is null then
    return jsonb_build_object('scheduled', false, 'purge_after', null);
  end if;
  return jsonb_build_object('scheduled', true, 'purge_after', v_purge_after);
end;
$$;

create function private.purge_due_account_deletions() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid;
  v_count integer := 0;
begin
  for v_user_id in
    select user_id
    from private.account_deletion_requests
    where purge_after <= statement_timestamp()
    order by purge_after
    limit 100
    for update skip locked
  loop
    insert into private.account_events (user_id, action)
    values (v_user_id, 'account_purged');
    delete from auth.users where id = v_user_id;
    if found then
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;

create function private.purge_inactive_empty_accounts(
  p_cutoff timestamptz default statement_timestamp() - interval '6 months'
) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid;
  v_count integer := 0;
begin
  if p_cutoff is null then
    raise exception 'Invalid inactivity cutoff' using errcode = '22023';
  end if;

  for v_user_id in
    select u.id
    from auth.users u
    where coalesce(u.last_sign_in_at, u.created_at) is not null
      and coalesce(u.last_sign_in_at, u.created_at) < p_cutoff
      and not exists (
        select 1 from public.challenges c where c.user_id = u.id
      )
      and not exists (
        select 1 from private.account_deletion_requests r where r.user_id = u.id
      )
    order by coalesce(u.last_sign_in_at, u.created_at), u.id
    limit 100
    for update of u skip locked
  loop
    insert into private.account_events (user_id, action)
    values (v_user_id, 'inactive_pruned');
    delete from auth.users where id = v_user_id;
    if found then
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;

create function private.run_account_cleanup() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  return jsonb_build_object(
    'purged_due', private.purge_due_account_deletions(),
    'pruned_inactive', private.purge_inactive_empty_accounts()
  );
end;
$$;

revoke all on function public.restore_savings_backup(jsonb) from public, anon, authenticated;
revoke all on function public.request_account_deletion() from public, anon, authenticated;
revoke all on function public.cancel_account_deletion() from public, anon, authenticated;
revoke all on function public.get_account_deletion_status() from public, anon, authenticated;
grant execute on function public.restore_savings_backup(jsonb) to authenticated;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;
grant execute on function public.get_account_deletion_status() to authenticated;

revoke all on function private.purge_due_account_deletions() from public, anon, authenticated;
revoke all on function private.purge_inactive_empty_accounts(timestamptz) from public, anon, authenticated;
revoke all on function private.run_account_cleanup() from public, anon, authenticated;

-- Supabase Cron is optional in local PostgreSQL; enable and schedule the daily cleanup when available.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    execute 'create extension if not exists pg_cron with schema pg_catalog';
    execute $cron$
      select cron.schedule(
        'saveloop-account-cleanup',
        '15 3 * * *',
        'select private.run_account_cleanup()'
      )
    $cron$;
  end if;
end;
$$;
