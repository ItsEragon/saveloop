-- Backup restore and account lifecycle checks. Run only against the disposable test database.
set plpgsql.check_asserts = on;
set timezone = 'UTC';

begin;

insert into auth.users (id, last_sign_in_at, created_at) values
  ('a1000000-0000-0000-0000-000000000001', statement_timestamp() - interval '2 days', statement_timestamp() - interval '10 days'),
  ('a1000000-0000-0000-0000-000000000002', statement_timestamp() - interval '2 days', statement_timestamp() - interval '10 days'),
  ('a1000000-0000-0000-0000-000000000003', statement_timestamp() - interval '7 months', statement_timestamp() - interval '8 months'),
  ('a1000000-0000-0000-0000-000000000004', statement_timestamp() - interval '7 months', statement_timestamp() - interval '8 months'),
  ('a1000000-0000-0000-0000-000000000005', statement_timestamp() - interval '5 months', statement_timestamp() - interval '8 months'),
  ('a1000000-0000-0000-0000-000000000006', statement_timestamp() - interval '2 days', statement_timestamp() - interval '10 days');

insert into public.beta_admissions (user_id) values
  ('a1000000-0000-0000-0000-000000000001'),
  ('a1000000-0000-0000-0000-000000000002'),
  ('a1000000-0000-0000-0000-000000000003'),
  ('a1000000-0000-0000-0000-000000000004'),
  ('a1000000-0000-0000-0000-000000000005');

insert into public.challenges (
  id, user_id, name, template_key, template_version, currency, currency_exponent,
  timezone, start_date, end_date, minimum_amount_minor, increment_minor,
  slot_count, origin_key
) values (
  'b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000004',
  'Inactive with data', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
  current_date - 10, current_date + 354, 100, 100, 365, 'initial'
);

set local role authenticated;
set local request.jwt.claim.sub = 'a1000000-0000-0000-0000-000000000001';

do $$
declare
  backup jsonb;
  bad jsonb;
  result jsonb;
begin
  backup := jsonb_build_object(
    'format', 'saveloop-backup',
    'version', 1,
    'exported_at', '2026-12-29T00:00:00.000Z',
    'profile', jsonb_build_object(
      'display_name', 'Restored User',
      'preferred_currency', 'INR',
      'timezone', 'Asia/Kolkata',
      'locale', 'en-IN'
    ),
    'challenges', jsonb_build_array(jsonb_build_object(
      'name', 'Restored Challenge',
      'template_key', 'standard',
      'template_version', 1,
      'currency', 'INR',
      'currency_exponent', 2,
      'timezone', 'Asia/Kolkata',
      'start_date', '2026-01-01',
      'end_date', '2026-12-31',
      'minimum_amount_minor', 100,
      'increment_minor', 100,
      'slot_count', 365,
      'origin_key', 'initial',
      'archived_at', null,
      'created_at', '2026-01-01T00:00:00.000Z',
      'entries', jsonb_build_array(
        jsonb_build_object(
          'slot_number', 1, 'amount_minor', 100,
          'saved_on', '2026-01-05', 'created_at', '2026-01-05T18:29:00.000Z'
        ),
        jsonb_build_object(
          'slot_number', 5, 'amount_minor', 500,
          'saved_on', '2026-01-06', 'created_at', '2026-01-06T18:29:00.000Z'
        )
      )
    ))
  );

  -- Reject malformed or inconsistent backups without writing anything.
  bad := jsonb_set(backup, '{version}', '2'::jsonb);
  begin
    perform public.restore_savings_backup(bad);
    raise exception 'Unexpected wrong version';
  exception when invalid_parameter_value then null;
  end;

  bad := jsonb_set(backup, '{challenges,0,template_key}', '"custom"'::jsonb);
  begin
    perform public.restore_savings_backup(bad);
    raise exception 'Unexpected custom template';
  exception when invalid_parameter_value then null;
  end;

  bad := jsonb_set(backup, '{challenges,0,entries,0,amount_minor}', '200'::jsonb);
  begin
    perform public.restore_savings_backup(bad);
    raise exception 'Unexpected wrong amount';
  exception when invalid_parameter_value then null;
  end;

  bad := jsonb_set(backup, '{challenges,0,entries,1,slot_number}', '1'::jsonb);
  begin
    perform public.restore_savings_backup(bad);
    raise exception 'Unexpected duplicate slot';
  exception when invalid_parameter_value then null;
  end;

  bad := jsonb_set(backup, '{challenges,0,entries,0,saved_on}', '"2026-01-04"'::jsonb);
  begin
    perform public.restore_savings_backup(bad);
    raise exception 'Unexpected mismatched saved_on';
  exception when invalid_parameter_value then null;
  end;

  assert not exists (select 1 from public.challenges where user_id = auth.uid());
  assert not exists (select 1 from public.profiles where id = auth.uid());

  result := public.restore_savings_backup(backup);
  assert result->>'status' = 'restored';
  assert (result->>'entries')::integer = 2;

  assert (select count(*) = 1 from public.challenges
    where name = 'Restored Challenge' and origin_key = 'initial');
  assert (select revision = 2 from public.challenges where name = 'Restored Challenge');
  assert (select count(*) = 2 from public.savings_entries);
  assert (
    select created_at = '2026-01-05T18:29:00Z'::timestamptz and saved_on = '2026-01-05'
      and amount_minor = 100
    from public.savings_entries where slot_number = 1
  );
  assert (
    select created_at = '2026-01-06T18:29:00Z'::timestamptz and saved_on = '2026-01-06'
      and amount_minor = 500
    from public.savings_entries where slot_number = 5
  );
  assert (
    select display_name = 'Restored User' and preferred_currency = 'INR'
      and timezone = 'Asia/Kolkata' and locale = 'en-IN'
    from public.profiles where id = auth.uid()
  );

  result := public.restore_savings_backup(backup);
  assert result->>'status' = 'not_empty';

  -- Normal writes still overwrite caller dates after a restore.
  result := public.record_savings_entry(
    (select id from public.challenges where name = 'Restored Challenge'), 9, 2
  );
  assert result->>'status' = 'recorded';
  assert (
    select saved_on = (created_at at time zone 'Asia/Kolkata')::date
      and created_at >= statement_timestamp() - interval '1 minute'
    from public.savings_entries where slot_number = 9
  );
end;
$$;

set local request.jwt.claim.sub = 'a1000000-0000-0000-0000-000000000002';

do $$
declare
  result jsonb;
  purge_time timestamptz;
begin
  result := public.request_account_deletion();
  assert result->>'status' = 'scheduled';
  purge_time := (result->>'purge_after')::timestamptz;
  assert purge_time >= statement_timestamp() + interval '30 days';
  assert (public.get_account_deletion_status()->>'scheduled')::boolean;
  assert (public.get_account_deletion_status()->>'purge_after')::timestamptz = purge_time;

  result := public.cancel_account_deletion();
  assert result->>'status' = 'cancelled';
  assert (public.get_account_deletion_status()->>'scheduled')::boolean = false;
  assert public.get_account_deletion_status()->'purge_after' = 'null'::jsonb;

  result := public.cancel_account_deletion();
  assert result->>'status' = 'none';

  result := public.request_account_deletion();
  assert result->>'status' = 'scheduled';
end;
$$;

set local request.jwt.claim.sub = 'a1000000-0000-0000-0000-000000000005';

do $$
declare
  result jsonb;
begin
  assert not exists (select 1 from public.profiles where id = auth.uid());
  result := public.update_profile_display_name('  Asha   Kumari  ');
  assert result->>'status' = 'updated';
  assert result->>'display_name' = 'Asha Kumari';
  assert (
    select display_name = 'Asha Kumari' and preferred_currency = 'INR'
      and timezone = 'Asia/Kolkata'
    from public.profiles where id = auth.uid()
  );

  result := public.update_profile_display_name('   ');
  assert result->>'status' = 'updated';
  assert result->'display_name' = 'null'::jsonb;
  assert (select display_name is null from public.profiles where id = auth.uid());

  begin
    perform public.update_profile_display_name(repeat('a', 81));
    raise exception 'Unexpected long display name';
  exception when invalid_parameter_value then null;
  end;
  assert (select display_name is null from public.profiles where id = auth.uid());
end;
$$;

set local request.jwt.claim.sub = 'a1000000-0000-0000-0000-000000000006';

do $$
begin
  begin
    perform public.restore_savings_backup('{"format":"saveloop-backup","version":1}'::jsonb);
    raise exception 'Unexpected unapproved restore';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.request_account_deletion();
    raise exception 'Unexpected unapproved deletion request';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.get_account_deletion_status();
    raise exception 'Unexpected unapproved status';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.update_profile_display_name('Nope');
    raise exception 'Unexpected unapproved display name update';
  exception when insufficient_privilege then null;
  end;
  assert not exists (select 1 from public.profiles where id = auth.uid());
end;
$$;

reset role;
set local role anon;
set local request.jwt.claim.sub = '';

do $$
begin
  begin
    perform public.restore_savings_backup('{}'::jsonb);
    raise exception 'Unexpected anonymous restore';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.request_account_deletion();
    raise exception 'Unexpected anonymous deletion request';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.update_profile_display_name('Nope');
    raise exception 'Unexpected anonymous display name update';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;

-- A due deletion purges auth user and app data while keeping audit events.
insert into auth.users (id) values ('a1000000-0000-0000-0000-000000000007');
insert into public.beta_admissions (user_id) values ('a1000000-0000-0000-0000-000000000007');
insert into public.profiles (id, preferred_currency, timezone) values
  ('a1000000-0000-0000-0000-000000000007', 'INR', 'Asia/Kolkata');
insert into public.challenges (
  id, user_id, name, template_key, template_version, currency, currency_exponent,
  timezone, start_date, end_date, minimum_amount_minor, increment_minor,
  slot_count, origin_key
) values (
  'b1000000-0000-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000007',
  'Due for purge', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
  current_date - 10, current_date + 354, 100, 100, 365, 'initial'
);
insert into public.savings_entries (challenge_id, slot_number)
values ('b1000000-0000-0000-0000-000000000007', 1);
insert into private.account_deletion_requests (user_id, requested_at, purge_after) values (
  'a1000000-0000-0000-0000-000000000007',
  statement_timestamp() - interval '31 days',
  statement_timestamp() - interval '1 day'
);

-- C is an empty account inactive for 7 months; B has a future deletion request;
-- D has data; E is only 5 months inactive.
update auth.users
set last_sign_in_at = statement_timestamp() - interval '7 months'
where id = 'a1000000-0000-0000-0000-000000000002';

do $$
declare
  result integer;
  cleanup jsonb;
begin
  result := private.purge_due_account_deletions();
  assert result = 1;
  assert not exists (select 1 from auth.users where id = 'a1000000-0000-0000-0000-000000000007');
  assert not exists (select 1 from public.profiles where id = 'a1000000-0000-0000-0000-000000000007');
  assert not exists (select 1 from public.challenges where user_id = 'a1000000-0000-0000-0000-000000000007');
  assert not exists (select 1 from public.savings_entries
    where challenge_id = 'b1000000-0000-0000-0000-000000000007');
  assert not exists (select 1 from public.beta_admissions
    where user_id = 'a1000000-0000-0000-0000-000000000007');
  assert not exists (select 1 from private.account_deletion_requests
    where user_id = 'a1000000-0000-0000-0000-000000000007');
  assert exists (select 1 from private.account_events
    where user_id = 'a1000000-0000-0000-0000-000000000007' and action = 'account_purged');

  result := private.purge_inactive_empty_accounts(statement_timestamp() - interval '6 months');
  assert result = 1;
  assert not exists (select 1 from auth.users where id = 'a1000000-0000-0000-0000-000000000003');
  assert exists (select 1 from private.account_events
    where user_id = 'a1000000-0000-0000-0000-000000000003' and action = 'inactive_pruned');
  assert exists (select 1 from auth.users where id = 'a1000000-0000-0000-0000-000000000004');
  assert exists (select 1 from public.challenges where user_id = 'a1000000-0000-0000-0000-000000000004');
  assert exists (select 1 from auth.users where id = 'a1000000-0000-0000-0000-000000000005');
  assert exists (select 1 from auth.users where id = 'a1000000-0000-0000-0000-000000000002');
  assert exists (select 1 from private.account_deletion_requests
    where user_id = 'a1000000-0000-0000-0000-000000000002');

  cleanup := private.run_account_cleanup();
  assert cleanup ? 'purged_due' and cleanup ? 'pruned_inactive';
  assert (cleanup->>'purged_due')::integer = 0;
  assert (cleanup->>'pruned_inactive')::integer = 0;
end;
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.restore_savings_backup(jsonb)',
    'public.request_account_deletion()',
    'public.cancel_account_deletion()',
    'public.get_account_deletion_status()',
    'public.update_profile_display_name(text)'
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

  assert not has_function_privilege('authenticated', 'private.purge_due_account_deletions()', 'EXECUTE');
  assert not has_function_privilege('authenticated', 'private.purge_inactive_empty_accounts(timestamptz)', 'EXECUTE');
  assert not has_function_privilege('authenticated', 'private.run_account_cleanup()', 'EXECUTE');
  assert not has_function_privilege('anon', 'private.run_account_cleanup()', 'EXECUTE');

  assert (select relrowsecurity from pg_class where oid = 'private.account_deletion_requests'::regclass);
  assert (select relrowsecurity from pg_class where oid = 'private.account_events'::regclass);
  assert not exists (select 1 from pg_policies
    where schemaname = 'private' and tablename in ('account_deletion_requests', 'account_events'));
  assert not has_table_privilege('authenticated', 'private.account_deletion_requests',
    'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER');
  assert not has_table_privilege('authenticated', 'private.account_events',
    'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER');
end;
$$;

rollback;
