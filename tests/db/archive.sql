-- Archive/unarchive and challenge limit checks. Disposable database only.
set plpgsql.check_asserts = on;
set timezone = 'UTC';

begin;

insert into auth.users (id) values
  ('c5000000-0000-0000-0000-000000000001'),
  ('c5000000-0000-0000-0000-000000000002'),
  ('c5000000-0000-0000-0000-000000000003'),
  ('c5000000-0000-0000-0000-000000000004');
insert into public.beta_admissions (user_id) values
  ('c5000000-0000-0000-0000-000000000001'),
  ('c5000000-0000-0000-0000-000000000002');
insert into public.profiles (id, preferred_currency, timezone) values
  ('c5000000-0000-0000-0000-000000000001', 'INR', 'UTC');
insert into public.challenges (
  id, user_id, name, template_key, template_version, currency, currency_exponent,
  timezone, start_date, end_date, minimum_amount_minor, increment_minor,
  slot_count, origin_key
) values
  ('d5000000-0000-0000-0000-000000000001', 'c5000000-0000-0000-0000-000000000001',
   'Completed', 'starter_30', 1, 'INR', 2, 'UTC', current_date, current_date + 29, 100, 100, 30, 'initial'),
  ('d5000000-0000-0000-0000-000000000002', 'c5000000-0000-0000-0000-000000000001',
   'Open', 'starter_30', 1, 'INR', 2, 'UTC', current_date, current_date + 29, 100, 100, 30, null),
  ('d5000000-0000-0000-0000-000000000003', 'c5000000-0000-0000-0000-000000000002',
   'Other tenant', 'starter_30', 1, 'INR', 2, 'UTC', current_date, current_date + 29, 100, 100, 30, 'initial');
insert into public.savings_entries (challenge_id, slot_number)
select 'd5000000-0000-0000-0000-000000000001', n from generate_series(1, 30) n;
update public.profiles
set active_challenge_id = 'd5000000-0000-0000-0000-000000000001'
where id = 'c5000000-0000-0000-0000-000000000001';

set local role authenticated;
set local request.jwt.claim.sub = 'c5000000-0000-0000-0000-000000000001';

do $$
declare
  result jsonb;
begin
  result := public.set_challenge_archived('d5000000-0000-0000-0000-000000000001', true, 1);
  assert result->>'status' = 'conflict';

  result := public.set_challenge_archived('d5000000-0000-0000-0000-000000000002', true, 0);
  assert result->>'status' = 'not_completed';

  result := public.set_challenge_archived('d5000000-0000-0000-0000-000000000001', true, 0);
  assert result->>'status' = 'updated';
  assert (select archived_at is not null and revision = 1 from public.challenges
    where id = 'd5000000-0000-0000-0000-000000000001');
  assert result->>'active_challenge_id' = 'd5000000-0000-0000-0000-000000000002';
  assert (select active_challenge_id = 'd5000000-0000-0000-0000-000000000002'
    from public.profiles where id = auth.uid());

  result := public.set_challenge_archived('d5000000-0000-0000-0000-000000000001', true, 1);
  assert result->>'status' = 'updated';
  assert (select revision = 1 from public.challenges
    where id = 'd5000000-0000-0000-0000-000000000001');

  result := public.set_challenge_archived('d5000000-0000-0000-0000-000000000001', false, 1);
  assert result->>'status' = 'updated';
  assert (select archived_at is null and revision = 2 from public.challenges
    where id = 'd5000000-0000-0000-0000-000000000001');

  result := public.set_challenge_archived('d5000000-0000-0000-0000-000000000003', true, 0);
  assert result->>'status' = 'not_found';
end;
$$;

reset role;
do $$
begin
  assert (select archived_at is null from public.challenges
    where id = 'd5000000-0000-0000-0000-000000000003');
end;
$$;

-- Filling active challenge switches to another non-archived challenge.
update public.profiles
set active_challenge_id = 'd5000000-0000-0000-0000-000000000001'
where id = 'c5000000-0000-0000-0000-000000000001';
set local role authenticated;
set local request.jwt.claim.sub = 'c5000000-0000-0000-0000-000000000001';
do $$
declare
  result jsonb;
begin
  result := public.set_challenge_archived('d5000000-0000-0000-0000-000000000001', true, 2);
  assert result->>'status' = 'updated';
  assert result->>'active_challenge_id' = 'd5000000-0000-0000-0000-000000000002';
end;
$$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'c5000000-0000-0000-0000-000000000003';
do $$
begin
  begin
    perform public.set_challenge_archived('d5000000-0000-0000-0000-000000000001', false, 3);
    raise exception 'Unexpected unapproved archive';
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
    perform public.set_challenge_archived('d5000000-0000-0000-0000-000000000001', false, 3);
    raise exception 'Unexpected anonymous archive';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;

-- Challenge cap: 50 per user, including archived rows.
do $$
declare
  n integer;
begin
  for n in 1..50 loop
    insert into public.challenges (
      user_id, name, template_key, template_version, currency, currency_exponent,
      timezone, start_date, end_date, minimum_amount_minor, increment_minor,
      slot_count, origin_key
    ) values (
      'c5000000-0000-0000-0000-000000000004', 'Limit ' || n, 'starter_30', 1,
      'INR', 2, 'UTC', current_date, current_date + 29, 100, 100, 30, null
    );
  end loop;
  begin
    insert into public.challenges (
      user_id, name, template_key, template_version, currency, currency_exponent,
      timezone, start_date, end_date, minimum_amount_minor, increment_minor,
      slot_count, origin_key
    ) values (
      'c5000000-0000-0000-0000-000000000004', 'Limit 51', 'starter_30', 1,
      'INR', 2, 'UTC', current_date, current_date + 29, 100, 100, 30, null
    );
    raise exception 'Unexpected 51st challenge';
  exception when sqlstate '54000' then null;
  end;
  assert (select count(*) = 50 from public.challenges
    where user_id = 'c5000000-0000-0000-0000-000000000004');
end;
$$;

do $$
declare
  fn text := 'public.set_challenge_archived(uuid,boolean,bigint)';
begin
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
  assert not has_function_privilege('authenticated', 'private.guard_challenge_limit()', 'EXECUTE');
  assert not has_function_privilege('anon', 'private.guard_challenge_limit()', 'EXECUTE');
end;
$$;

rollback;
