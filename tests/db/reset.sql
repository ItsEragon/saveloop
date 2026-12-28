-- Synthetic empty-challenge reset checks. Run only against the disposable test database.
set plpgsql.check_asserts = on;
set timezone = 'UTC';

begin;

insert into auth.users (id) values
  ('80000000-0000-0000-0000-000000000001'),
  ('80000000-0000-0000-0000-000000000002'),
  ('80000000-0000-0000-0000-000000000003');

insert into public.beta_admissions (user_id) values
  ('80000000-0000-0000-0000-000000000001'),
  ('80000000-0000-0000-0000-000000000002');

insert into public.challenges (
  id, user_id, name, template_key, template_version, currency, currency_exponent,
  timezone, start_date, end_date, minimum_amount_minor, increment_minor,
  slot_count, origin_key
) values
  ('90000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000001',
   'Reset A', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
   current_date, current_date + 364, 100, 100, 365, 'initial'),
  ('90000000-0000-0000-0000-000000000002', '80000000-0000-0000-0000-000000000002',
   'Non-empty B', 'standard', 1, 'USD', 2, 'America/New_York',
   current_date - 10, current_date + 354, 100, 100, 365, 'initial'),
  ('90000000-0000-0000-0000-000000000003', '80000000-0000-0000-0000-000000000001',
   'Other A', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
   current_date, current_date + 364, 100, 100, 365, 'other'),
  ('90000000-0000-0000-0000-000000000004', '80000000-0000-0000-0000-000000000003',
   'Unapproved C', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
   current_date, current_date + 364, 100, 100, 365, 'initial');

insert into public.savings_entries (challenge_id, slot_number) values
  ('90000000-0000-0000-0000-000000000002', 1);

set local role authenticated;
set local request.jwt.claim.sub = '80000000-0000-0000-0000-000000000001';

do $$
declare
  result jsonb;
  user_b constant uuid := '80000000-0000-0000-0000-000000000002';
begin
  result := public.reset_empty_initial_challenge('90000000-0000-0000-0000-000000000001', 0);
  assert result->>'status' = 'reset';
  assert not exists (select 1 from public.challenges where id = '90000000-0000-0000-0000-000000000001');

  result := public.reset_empty_initial_challenge('90000000-0000-0000-0000-000000000003', 0);
  assert result->>'status' = 'not_found';
  assert exists (select 1 from public.challenges where id = '90000000-0000-0000-0000-000000000003');

  result := public.reset_empty_initial_challenge('90000000-0000-0000-0000-000000000002', 0);
  assert result->>'status' = 'not_found';
end;
$$;

reset role;
insert into public.challenges (
  id, user_id, name, template_key, template_version, currency, currency_exponent,
  timezone, start_date, end_date, minimum_amount_minor, increment_minor,
  slot_count, origin_key
) values (
  '90000000-0000-0000-0000-000000000005', '80000000-0000-0000-0000-000000000001',
  'Reset A again', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
  current_date, current_date + 364, 100, 100, 365, 'initial'
);

set local role authenticated;
set local request.jwt.claim.sub = '80000000-0000-0000-0000-000000000002';

do $$
declare
  result jsonb;
begin
  result := public.reset_empty_initial_challenge('90000000-0000-0000-0000-000000000005', 0);
  assert result->>'status' = 'not_found';
end;
$$;

set local request.jwt.claim.sub = '80000000-0000-0000-0000-000000000001';

do $$
declare
  result jsonb;
begin
  result := public.reset_empty_initial_challenge('90000000-0000-0000-0000-000000000005', 1);
  assert result->>'status' = 'conflict';
  assert (result->>'challenge_revision')::bigint = 0;
  assert exists (select 1 from public.challenges where id = '90000000-0000-0000-0000-000000000005');

  result := public.reset_empty_initial_challenge('90000000-0000-0000-0000-000000000005', 0);
  assert result->>'status' = 'reset';
  assert not exists (select 1 from public.challenges where id = '90000000-0000-0000-0000-000000000005');
end;
$$;

set local request.jwt.claim.sub = '80000000-0000-0000-0000-000000000002';

do $$
declare
  result jsonb;
begin
  result := public.reset_empty_initial_challenge('90000000-0000-0000-0000-000000000002', 0);
  assert result->>'status' = 'not_empty';
  assert (result->>'challenge_revision')::bigint = 0;
  assert exists (select 1 from public.challenges where id = '90000000-0000-0000-0000-000000000002');
  assert (select count(*) = 1 from public.savings_entries where challenge_id = '90000000-0000-0000-0000-000000000002');
end;
$$;

set local request.jwt.claim.sub = '80000000-0000-0000-0000-000000000003';

do $$
begin
  begin
    perform public.reset_empty_initial_challenge('90000000-0000-0000-0000-000000000004', 0);
    raise exception 'Unexpected unapproved reset';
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
    perform public.reset_empty_initial_challenge('90000000-0000-0000-0000-000000000004', 0);
    raise exception 'Unexpected anonymous reset';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
do $$
declare
  fn constant text := 'public.reset_empty_initial_challenge(uuid,bigint)';
begin
  assert exists (select 1 from public.challenges where id = '90000000-0000-0000-0000-000000000004');
  assert exists (select 1 from public.challenges where id = '90000000-0000-0000-0000-000000000002');
  assert (select count(*) = 1 from public.savings_entries where challenge_id = '90000000-0000-0000-0000-000000000002');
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
end;
$$;

rollback;
