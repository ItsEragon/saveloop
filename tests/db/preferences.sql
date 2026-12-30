-- Default currency/time zone preference checks. Disposable database only.
set plpgsql.check_asserts = on;
set timezone = 'UTC';

begin;

insert into auth.users (id) values
  ('c6000000-0000-0000-0000-000000000001'),
  ('c6000000-0000-0000-0000-000000000002'),
  ('c6000000-0000-0000-0000-000000000003');
insert into public.beta_admissions (user_id) values
  ('c6000000-0000-0000-0000-000000000001'),
  ('c6000000-0000-0000-0000-000000000002');

set local role authenticated;
set local request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000001';

do $$
declare
  result jsonb;
begin
  result := public.update_profile_preferences(' usd ', 'America/New_York');
  assert result->>'status' = 'updated';
  assert result->>'preferred_currency' = 'USD';
  assert result->>'timezone' = 'America/New_York';
  assert (select preferred_currency = 'USD' and timezone = 'America/New_York'
    from public.profiles where id = auth.uid());

  result := public.update_profile_preferences('EUR', 'Europe/Berlin');
  assert result->>'preferred_currency' = 'EUR';
  assert (select preferred_currency = 'EUR' and timezone = 'Europe/Berlin'
    from public.profiles where id = auth.uid());

  begin
    perform public.update_profile_preferences('XYZ', 'UTC');
    raise exception 'Expected invalid currency rejection';
  exception when sqlstate '22023' then null;
  end;

  begin
    perform public.update_profile_preferences('INR', 'Mars/Base');
    raise exception 'Expected invalid time zone rejection';
  exception when sqlstate '22023' then null;
  end;

  begin
    perform public.update_profile_preferences('INR', 'posix/UTC');
    raise exception 'Expected posix time zone rejection';
  exception when sqlstate '22023' then null;
  end;

  assert (select preferred_currency = 'EUR' and timezone = 'Europe/Berlin'
    from public.profiles where id = auth.uid());
end;
$$;

-- A second user can only change their own row.
set local request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000002';
do $$
declare
  result jsonb;
begin
  result := public.update_profile_preferences('GBP', 'UTC');
  assert result->>'status' = 'updated';
  assert (select preferred_currency = 'GBP' and timezone = 'UTC'
    from public.profiles where id = auth.uid());
end;
$$;
reset role;
do $$
begin
  assert (select preferred_currency = 'EUR' and timezone = 'Europe/Berlin'
    from public.profiles where id = 'c6000000-0000-0000-0000-000000000001');
  assert (select preferred_currency = 'GBP' and timezone = 'UTC'
    from public.profiles where id = 'c6000000-0000-0000-0000-000000000002');
end;
$$;

-- Unapproved users are rejected.
set local role authenticated;
set local request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000003';
do $$
begin
  begin
    perform public.update_profile_preferences('INR', 'Asia/Kolkata');
    raise exception 'Expected not admitted rejection';
  exception when sqlstate '42501' then null;
  end;
  assert not exists (select 1 from public.profiles where id = auth.uid());
end;
$$;

-- Anonymous callers cannot execute the function.
reset role;
do $$
declare
  fn text := 'public.update_profile_preferences(text,text)';
begin
  assert (select prosecdef from pg_proc where oid = to_regprocedure(fn));
  assert (
    select exists (
      select 1
      from pg_proc p
      cross join lateral unnest(p.proconfig) as setting
      where p.oid = to_regprocedure(fn) and setting like 'search_path=%'
    )
  );
  assert not has_function_privilege('anon', fn, 'EXECUTE');
  assert has_function_privilege('authenticated', fn, 'EXECUTE');
  assert not has_table_privilege('authenticated', 'public.profiles', 'UPDATE');
end;
$$;

rollback;
