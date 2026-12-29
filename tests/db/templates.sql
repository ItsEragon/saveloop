-- Multi-template, active-challenge, extension and v2 restore checks. Disposable database only.
set plpgsql.check_asserts = on;
set timezone = 'UTC';

begin;

insert into auth.users (id) values
  ('b2000000-0000-0000-0000-000000000001'),
  ('b2000000-0000-0000-0000-000000000002'),
  ('b2000000-0000-0000-0000-000000000003'),
  ('b2000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000005'),
  ('b2000000-0000-0000-0000-000000000006');
insert into public.beta_admissions (user_id) values
  ('b2000000-0000-0000-0000-000000000001'),
  ('b2000000-0000-0000-0000-000000000002'),
  ('b2000000-0000-0000-0000-000000000003'),
  ('b2000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000005');

set local role authenticated;
set local request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000001';

do $$
declare
  starter jsonb;
  upcoming jsonb;
  blocked jsonb;
  result jsonb;
  starter_id uuid;
  upcoming_id uuid;
  b_challenge uuid;
begin
  starter := public.create_challenge(
    '30-Day Savings', 'INR', 'UTC', current_date, 'starter_30', 'initial'
  );
  assert starter->>'template_key' = 'starter_30';
  assert starter->>'slot_count' = '30';
  assert (starter->>'end_date')::date = current_date + 29;
  starter_id := (starter->>'id')::uuid;
  assert (select active_challenge_id = starter_id from public.profiles where id = auth.uid());

  blocked := public.create_challenge(
    'Overlapping', 'INR', 'UTC', current_date, 'starter_30', null
  );
  assert blocked->>'status' = 'blocked';
  assert (blocked->>'available_from')::date = current_date + 30;
  assert (select count(*) = 1 from public.challenges where user_id = auth.uid());

  upcoming := public.create_challenge(
    '60-Day Savings', 'INR', 'UTC', current_date + 30, 'builder_60', null
  );
  assert upcoming->>'template_key' = 'builder_60';
  assert (upcoming->>'end_date')::date = current_date + 89;
  upcoming_id := (upcoming->>'id')::uuid;
  -- The open current challenge stays active while a future one is scheduled.
  assert (select active_challenge_id = starter_id from public.profiles where id = auth.uid());

  result := public.set_active_challenge(upcoming_id);
  assert result->>'status' = 'updated';
  assert (select active_challenge_id = upcoming_id from public.profiles where id = auth.uid());

  result := public.record_savings_entry(starter_id, 1, 0);
  assert result->>'status' = 'recorded';

  result := public.extend_challenge(starter_id, 0);
  assert result->>'status' = 'conflict';

  result := public.extend_challenge(starter_id, 1);
  assert result->>'status' = 'extended';
  assert result->>'template_key' = 'builder_60';
  assert (result->>'slot_count')::integer = 60;
  assert (result->>'end_date')::date = current_date + 59;
  assert result->>'name' = '60-Day Savings';
  assert (result->>'revision')::bigint = 2;
  assert (
    select count(*) = 1 and min(slot_number) = 1 and min(amount_minor) = 100
    from public.savings_entries where challenge_id = starter_id
  );
  result := public.record_savings_entry(starter_id, 31, 2);
  assert result->>'status' = 'recorded';

  result := public.set_active_challenge('b2000000-0000-0000-0000-000000000099');
  assert result->>'status' = 'not_found';
  assert (select active_challenge_id = upcoming_id from public.profiles where id = auth.uid());

  result := public.delete_empty_challenge(upcoming_id);
  assert result->>'status' = 'deleted';
  assert result->>'active_challenge_id' = starter_id::text;
  assert (select active_challenge_id = starter_id from public.profiles where id = auth.uid());

  result := public.delete_empty_challenge(starter_id);
  assert result->>'status' = 'not_empty';
end;
$$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000002';

do $$
declare
  custom jsonb;
  result jsonb;
begin
  custom := public.create_challenge(
    'My custom plan', 'USD', 'America/New_York', current_date, 'starter_30', 'initial'
  );
  assert custom->>'name' = 'My custom plan';
  result := public.extend_challenge((custom->>'id')::uuid, 0);
  assert result->>'status' = 'extended';
  assert result->>'name' = 'My custom plan';
  assert result->>'template_key' = 'builder_60';
end;
$$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000003';

do $$
declare
  starter jsonb;
  second jsonb;
  starter_id uuid;
  n integer;
begin
  starter := public.create_challenge(
    'Early finished', 'INR', 'UTC', current_date, 'starter_30', 'initial'
  );
  starter_id := (starter->>'id')::uuid;
  for n in 1..30 loop
    assert (public.record_savings_entry(starter_id, n, n - 1)->>'status') = 'recorded';
  end loop;
  second := public.create_challenge(
    'Second today', 'INR', 'UTC', current_date, 'starter_30', null
  );
  assert second->>'id' is not null;
  assert (select active_challenge_id = (second->>'id')::uuid from public.profiles where id = auth.uid());
end;
$$;

reset role;
-- User D: past-due and expired extension checks.
set local role authenticated;
set local request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000004';

do $$
declare
  old_challenge jsonb;
  new_challenge jsonb;
  result jsonb;
  old_id uuid;
begin
  old_challenge := public.create_challenge(
    'Past due', 'INR', 'UTC', current_date - 40, 'starter_30', 'initial'
  );
  old_id := (old_challenge->>'id')::uuid;
  result := public.extend_challenge(old_id, 0);
  assert result->>'status' = 'expired';
  assert (select template_key = 'starter_30' from public.challenges where id = old_id);

  new_challenge := public.create_challenge(
    'Fresh start', 'INR', 'UTC', current_date, 'starter_30', null
  );
  assert new_challenge->>'id' is not null;
  assert (select active_challenge_id = (new_challenge->>'id')::uuid from public.profiles where id = auth.uid());
end;
$$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000006';

do $$
begin
  begin
    perform public.create_challenge('No', 'INR', 'UTC', current_date, 'starter_30', 'initial');
    raise exception 'Unexpected unapproved create';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.extend_challenge('b2000000-0000-0000-0000-000000000099', 0);
    raise exception 'Unexpected unapproved extend';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.set_active_challenge('b2000000-0000-0000-0000-000000000099');
    raise exception 'Unexpected unapproved active';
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
    perform public.create_challenge('No', 'INR', 'UTC', current_date, 'starter_30', 'initial');
    raise exception 'Unexpected anonymous create';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;

-- User R restores a v2 backup with two templates and an active non-initial challenge.
set local role authenticated;
set local request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000005';

do $$
declare
  backup jsonb := jsonb_build_object(
    'format', 'saveloop-backup',
    'version', 2,
    'exported_at', '2026-12-29T00:00:00.000Z',
    'active_challenge_index', 1,
    'profile', jsonb_build_object(
      'display_name', 'Restored Two',
      'preferred_currency', 'INR',
      'timezone', 'Asia/Kolkata',
      'locale', 'en-IN'
    ),
    'challenges', jsonb_build_array(
      jsonb_build_object(
        'name', '30-Day Savings',
        'template_key', 'starter_30',
        'template_version', 1,
        'currency', 'INR',
        'currency_exponent', 2,
        'timezone', 'Asia/Kolkata',
        'start_date', '2026-01-01',
        'end_date', '2026-01-30',
        'minimum_amount_minor', 100,
        'increment_minor', 100,
        'slot_count', 30,
        'origin_key', 'initial',
        'archived_at', null,
        'created_at', '2026-01-01T00:00:00.000Z',
        'entries', jsonb_build_array(
          jsonb_build_object(
            'slot_number', 1, 'amount_minor', 100,
            'saved_on', '2026-01-05', 'created_at', '2026-01-05T18:29:00.000Z'
          )
        )
      ),
      jsonb_build_object(
        'name', '90-Day Savings',
        'template_key', 'stretch_90',
        'template_version', 1,
        'currency', 'INR',
        'currency_exponent', 2,
        'timezone', 'Asia/Kolkata',
        'start_date', '2026-02-01',
        'end_date', '2026-05-01',
        'minimum_amount_minor', 100,
        'increment_minor', 100,
        'slot_count', 90,
        'origin_key', null,
        'archived_at', null,
        'created_at', '2026-02-01T00:00:00.000Z',
        'entries', jsonb_build_array(
          jsonb_build_object(
            'slot_number', 31, 'amount_minor', 3100,
            'saved_on', '2026-02-06', 'created_at', '2026-02-06T18:29:00.000Z'
          )
        )
      )
    )
  );
  result jsonb;
  active_id uuid;
  bad jsonb;
begin
  result := public.restore_savings_backup(backup);
  assert result->>'status' = 'restored';
  assert (result->>'challenges')::integer = 2;
  assert (result->>'entries')::integer = 2;
  active_id := (result->>'challenge_id')::uuid;
  assert (select active_challenge_id = active_id from public.profiles where id = auth.uid());
  assert (select display_name = 'Restored Two' from public.profiles where id = auth.uid());
  assert (select count(*) = 2 from public.challenges);
  assert (select count(*) = 1 from public.challenges
    where name = '90-Day Savings' and template_key = 'stretch_90' and slot_count = 90);
  assert (select count(*) = 1 from public.challenges
    where name = '30-Day Savings' and template_key = 'starter_30' and slot_count = 30);
  assert (
    select saved_on = '2026-02-06' and created_at = '2026-02-06T18:29:00Z'::timestamptz
    from public.savings_entries where slot_number = 31
  );
  result := public.restore_savings_backup(backup);
  assert result->>'status' = 'not_empty';
end;
$$;

reset role;
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.create_challenge(text,text,text,date,text,text)',
    'public.set_active_challenge(uuid)',
    'public.extend_challenge(uuid,bigint)',
    'public.delete_empty_challenge(uuid)',
    'public.restore_savings_backup(jsonb)'
  ] loop
    assert (select prosecdef from pg_proc where oid = to_regprocedure(fn));
    assert (
      select exists (
        select 1 from pg_proc p
        cross join lateral unnest(p.proconfig) as setting
        where p.oid = to_regprocedure(fn) and setting like 'search_path=%'
      )
    );
    assert has_function_privilege('authenticated', to_regprocedure(fn), 'EXECUTE');
    assert not has_function_privilege('anon', to_regprocedure(fn), 'EXECUTE');
  end loop;
end;
$$;

rollback;
