-- Synthetic command checks. Run only against the disposable test database.
set plpgsql.check_asserts = on;
set timezone = 'UTC';

begin;

insert into auth.users (id) values
  ('40000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000002'),
  ('40000000-0000-0000-0000-000000000003');

insert into public.beta_admissions (user_id) values
  ('40000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000002');

insert into public.challenges (
  id, user_id, name, template_key, template_version, currency, currency_exponent,
  timezone, start_date, end_date, minimum_amount_minor, increment_minor,
  slot_count, origin_key, archived_at
) values
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001',
   'Record A', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
   current_date - 10, current_date + 354, 100, 100, 365, 'record_a', null),
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000002',
   'Record B', 'standard', 1, 'USD', 2, 'America/New_York',
   current_date - 10, current_date + 354, 100, 100, 365, 'record_b', null),
  ('50000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001',
   'Future A', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
   current_date + 5, current_date + 369, 100, 100, 365, 'future_a', null),
  ('50000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000001',
   'Archived A', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
   current_date - 10, current_date + 354, 100, 100, 365, 'archived_a', statement_timestamp());

set local role authenticated;
set local request.jwt.claim.sub = '40000000-0000-0000-0000-000000000001';

do $$
declare
  first_result jsonb;
  second_result jsonb;
  user_a constant uuid := '40000000-0000-0000-0000-000000000001';
begin
  first_result := public.create_initial_challenge(
    '  My 2027 Challenge  ', 'INR', 'Asia/Kolkata', date '2027-01-01', ' initial '
  );
  assert first_result->>'name' = 'My 2027 Challenge';
  assert first_result->>'currency' = 'INR';
  assert (first_result->>'currency_exponent')::int = 2;
  assert first_result->>'timezone' = 'Asia/Kolkata';
  assert first_result->>'start_date' = '2027-01-01';
  assert first_result->>'end_date' = '2027-12-31';
  assert (first_result->>'minimum_amount_minor')::bigint = 100;
  assert (first_result->>'increment_minor')::bigint = 100;
  assert (first_result->>'slot_count')::int = 365;
  assert (first_result->>'revision')::bigint = 0;
  assert (first_result->>'archived_at') is null;
  assert (select preferred_currency = 'INR' and timezone = 'Asia/Kolkata'
    from public.profiles where id = user_a);

  second_result := public.create_initial_challenge(
    'Other', 'USD', 'America/New_York', date '2027-02-01', 'initial'
  );
  assert second_result->>'id' = first_result->>'id';
  assert second_result->>'name' = 'My 2027 Challenge';
  assert second_result->>'currency' = 'INR';
  assert (select preferred_currency = 'INR' and timezone = 'Asia/Kolkata'
    from public.profiles where id = user_a);
  assert (select count(*) = 1 from public.challenges
    where user_id = user_a and origin_key = 'initial');

  begin
    perform public.create_initial_challenge('   ', 'INR', 'Asia/Kolkata', date '2027-01-01', 'x');
    raise exception 'Unexpected blank challenge name';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.create_initial_challenge('Name', 'JPY', 'Asia/Kolkata', date '2027-01-01', 'x');
    raise exception 'Unexpected unsupported currency';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.create_initial_challenge('Name', 'INR', 'Invalid/Zone', date '2027-01-01', 'x');
    raise exception 'Unexpected invalid timezone';
  exception when check_violation then null;
  end;
  begin
    perform public.create_initial_challenge('Name', 'INR', 'Asia/Kolkata', date '2027-01-01', '  ');
    raise exception 'Unexpected blank origin key';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.create_initial_challenge('Name', 'INR', 'Asia/Kolkata', null, 'x');
    raise exception 'Unexpected null start date';
  exception when invalid_parameter_value then null;
  end;
  assert (select count(*) = 1 from public.challenges
    where user_id = user_a and origin_key = 'initial');
end;
$$;

do $$
declare
  result jsonb;
  entry_one uuid;
  entry_two uuid;
  old_entry uuid;
  target_id constant uuid := '50000000-0000-0000-0000-000000000001';
begin
  result := public.record_savings_entry(target_id, 1, 0);
  assert result->>'status' = 'recorded';
  assert (result->>'challenge_revision')::bigint = 1;
  assert (result->'entry'->>'amount_minor')::bigint = 100;
  assert (result->'entry'->>'slot_number')::int = 1;
  entry_one := (result->'entry'->>'id')::uuid;
  assert (select count(*) = 1 from public.savings_entries where challenge_id = target_id);
  assert (select saved_on = (created_at at time zone 'Asia/Kolkata')::date
    from public.savings_entries where id = entry_one);

  result := public.record_savings_entry(target_id, 1, 1);
  assert result->>'status' = 'already_recorded';
  assert (result->>'challenge_revision')::bigint = 1;
  assert (result->'entry'->>'id')::uuid = entry_one;
  assert (select count(*) = 1 from public.savings_entries where challenge_id = target_id);

  result := public.record_savings_entry(target_id, 1, 0);
  assert result->>'status' = 'already_recorded';
  assert (result->>'challenge_revision')::bigint = 1;

  result := public.record_savings_entry(target_id, 2, 0);
  assert result->>'status' = 'conflict';
  assert (result->>'challenge_revision')::bigint = 1;
  assert (select count(*) = 1 from public.savings_entries where challenge_id = target_id);

  begin
    perform public.record_savings_entry(target_id, 0, 1);
    raise exception 'Unexpected slot 0';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.record_savings_entry(target_id, 366, 1);
    raise exception 'Unexpected slot 366';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.record_savings_entry(null, 1, 1);
    raise exception 'Unexpected null challenge';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.record_savings_entry(target_id, 1, -1);
    raise exception 'Unexpected negative revision';
  exception when invalid_parameter_value then null;
  end;

  result := public.record_savings_entry(target_id, 2, 1);
  assert result->>'status' = 'recorded';
  assert (result->>'challenge_revision')::bigint = 2;
  assert (result->'entry'->>'amount_minor')::bigint = 200;
  entry_two := (result->'entry'->>'id')::uuid;
  assert entry_two <> entry_one;
  assert (select count(*) = 2 from public.savings_entries where challenge_id = target_id);

  result := public.undo_savings_entry(target_id, entry_one, 1);
  assert result->>'status' = 'conflict';
  assert (result->>'challenge_revision')::bigint = 2;
  assert exists (select 1 from public.savings_entries where id = entry_one);

  result := public.undo_savings_entry(target_id, entry_one, 2);
  assert result->>'status' = 'undone';
  assert (result->>'challenge_revision')::bigint = 3;
  assert (result->>'entry_id')::uuid = entry_one;
  assert (result->>'slot_number')::int = 1;
  assert (result->>'amount_minor')::bigint = 100;
  assert (select count(*) = 1 from public.savings_entries where challenge_id = target_id);
  assert not exists (select 1 from public.savings_entries where id = entry_one);

  result := public.undo_savings_entry(target_id, entry_one, 3);
  assert result->>'status' = 'already_undone';
  assert (result->>'challenge_revision')::bigint = 3;
  assert (select revision = 3 from public.challenges where id = target_id);

  old_entry := entry_one;
  result := public.record_savings_entry(target_id, 1, 3);
  assert result->>'status' = 'recorded';
  assert (result->>'challenge_revision')::bigint = 4;
  entry_one := (result->'entry'->>'id')::uuid;
  assert entry_one <> old_entry;
  assert entry_one <> entry_two;

  -- A stale undo of the old entry ID must not delete the replacement slot entry.
  result := public.undo_savings_entry(target_id, old_entry, 4);
  assert result->>'status' = 'already_undone';
  assert (result->>'challenge_revision')::bigint = 4;
  assert exists (select 1 from public.savings_entries where id = entry_one);
  assert exists (select 1 from public.savings_entries where id = entry_two);
  assert (select count(*) = 2 from public.savings_entries where challenge_id = target_id);

  result := public.undo_savings_entry(target_id, entry_one, 3);
  assert result->>'status' = 'conflict';
  assert (result->>'challenge_revision')::bigint = 4;
  assert exists (select 1 from public.savings_entries where id = entry_one);

  result := public.undo_savings_entry(target_id, entry_one, 4);
  assert result->>'status' = 'undone';
  assert (result->>'challenge_revision')::bigint = 5;
  assert (select count(*) = 1 from public.savings_entries where challenge_id = target_id);
  assert exists (select 1 from public.savings_entries where id = entry_two);
end;
$$;

do $$
declare
  result jsonb;
  future_id constant uuid := '50000000-0000-0000-0000-000000000003';
  archived_id constant uuid := '50000000-0000-0000-0000-000000000004';
begin
  result := public.record_savings_entry(future_id, 1, 0);
  assert result->>'status' = 'not_started';
  assert (result->>'challenge_revision')::bigint = 0;
  assert not exists (select 1 from public.savings_entries where challenge_id = future_id);

  result := public.record_savings_entry(archived_id, 1, 0);
  assert result->>'status' = 'archived';
  assert (result->>'challenge_revision')::bigint = 0;
  assert not exists (select 1 from public.savings_entries where challenge_id = archived_id);

  result := public.undo_savings_entry(archived_id, gen_random_uuid(), 0);
  assert result->>'status' = 'already_undone';
  assert (result->>'challenge_revision')::bigint = 0;

  result := public.record_savings_entry(gen_random_uuid(), 1, 0);
  assert result->>'status' = 'not_found';
  result := public.undo_savings_entry(gen_random_uuid(), gen_random_uuid(), 0);
  assert result->>'status' = 'not_found';
end;
$$;

reset role;
select set_config(
  'test.c1_entry',
  (select id::text from public.savings_entries
   where challenge_id = '50000000-0000-0000-0000-000000000001' and slot_number = 2),
  true
);

set local role authenticated;
set local request.jwt.claim.sub = '40000000-0000-0000-0000-000000000002';

do $$
declare
  result jsonb;
  challenge_b constant uuid := '50000000-0000-0000-0000-000000000002';
  challenge_a constant uuid := '50000000-0000-0000-0000-000000000001';
begin
  result := public.record_savings_entry(challenge_b, 1, 0);
  assert result->>'status' = 'recorded';
  assert (result->>'challenge_revision')::bigint = 1;

  result := public.record_savings_entry(challenge_a, 3, 5);
  assert result->>'status' = 'not_found';
  result := public.undo_savings_entry(challenge_a, current_setting('test.c1_entry')::uuid, 5);
  assert result->>'status' = 'not_found';
end;
$$;

reset role;
do $$
begin
  assert exists (
    select 1 from public.savings_entries
    where id = current_setting('test.c1_entry')::uuid
      and challenge_id = '50000000-0000-0000-0000-000000000001'
  );
  assert (select revision = 5 from public.challenges where id = '50000000-0000-0000-0000-000000000001');
  assert not exists (
    select 1 from public.savings_entries
    where challenge_id = '50000000-0000-0000-0000-000000000001' and slot_number = 3
  );
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '40000000-0000-0000-0000-000000000003';

do $$
begin
  assert not public.is_admitted();
  assert (select count(*) = 0 from public.profiles);
  assert (select count(*) = 0 from public.challenges);
  assert (select count(*) = 0 from public.savings_entries);
  begin
    perform public.create_initial_challenge('Nope', 'INR', 'Asia/Kolkata', current_date, 'nope');
    raise exception 'Unexpected unapproved challenge creation';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_savings_entry('50000000-0000-0000-0000-000000000001', 3, 5);
    raise exception 'Unexpected unapproved record';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.undo_savings_entry('50000000-0000-0000-0000-000000000001', gen_random_uuid(), 5);
    raise exception 'Unexpected unapproved undo';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
set local role anon;
set local request.jwt.claim.sub = '';

do $$
begin
  begin
    perform public.create_initial_challenge('Nope', 'INR', 'UTC', current_date, 'nope');
    raise exception 'Unexpected anonymous challenge creation';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_savings_entry('50000000-0000-0000-0000-000000000001', 3, 5);
    raise exception 'Unexpected anonymous record';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.undo_savings_entry('50000000-0000-0000-0000-000000000001', gen_random_uuid(), 5);
    raise exception 'Unexpected anonymous undo';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.create_initial_challenge(text,text,text,date,text)',
    'public.record_savings_entry(uuid,integer,bigint)',
    'public.undo_savings_entry(uuid,uuid,bigint)'
  ] loop
    assert (select prosecdef from pg_proc where oid = to_regprocedure(fn));
    assert (
      select exists (
        select 1
        from pg_proc p
        cross join lateral unnest(p.proconfig) as setting
        where p.oid = to_regprocedure(fn) and setting like 'search_path=%'
      )
    );
    assert has_function_privilege('authenticated', to_regprocedure(fn), 'EXECUTE');
    assert not has_function_privilege('anon', to_regprocedure(fn), 'EXECUTE');
  end loop;
  assert not has_table_privilege('authenticated', 'public.profiles', 'INSERT,UPDATE,DELETE');
  assert not has_table_privilege('authenticated', 'public.challenges', 'INSERT,UPDATE,DELETE');
  assert not has_table_privilege('authenticated', 'public.savings_entries', 'INSERT,UPDATE,DELETE');
end;
$$;

rollback;
