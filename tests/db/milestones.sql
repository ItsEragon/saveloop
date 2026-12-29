-- Milestone acknowledgement checks. Disposable database only.
set plpgsql.check_asserts = on;
set timezone = 'UTC';

begin;

insert into auth.users (id) values
  ('c3000000-0000-0000-0000-000000000001'),
  ('c3000000-0000-0000-0000-000000000002'),
  ('c3000000-0000-0000-0000-000000000003');
insert into public.beta_admissions (user_id) values
  ('c3000000-0000-0000-0000-000000000001'),
  ('c3000000-0000-0000-0000-000000000002');

insert into public.challenges (
  id, user_id, name, template_key, template_version, currency, currency_exponent,
  timezone, start_date, end_date, minimum_amount_minor, increment_minor,
  slot_count, origin_key
) values
  ('d3000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000001',
   'A', 'starter_30', 1, 'INR', 2, 'UTC', current_date, current_date + 29, 100, 100, 30, 'initial'),
  ('d3000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000002',
   'B', 'starter_30', 1, 'INR', 2, 'UTC', current_date, current_date + 29, 100, 100, 30, 'initial');

set local role authenticated;
set local request.jwt.claim.sub = 'c3000000-0000-0000-0000-000000000001';

do $$
declare
  result jsonb;
begin
  result := public.acknowledge_milestones(
    'd3000000-0000-0000-0000-000000000001',
    array['first_entry', 'target_25', 'target_25']
  );
  assert result->>'status' = 'acknowledged';
  assert (result->>'count')::integer = 2;
  assert (select count(*) = 2 from public.milestone_acknowledgements
    where challenge_id = 'd3000000-0000-0000-0000-000000000001');

  result := public.acknowledge_milestones(
    'd3000000-0000-0000-0000-000000000001',
    array['first_entry']
  );
  assert (result->>'count')::integer = 0;

  result := public.acknowledge_milestones(
    'd3000000-0000-0000-0000-000000000002',
    array['first_entry']
  );
  assert result->>'status' = 'not_found';
  assert (select count(*) = 0 from public.milestone_acknowledgements
    where challenge_id = 'd3000000-0000-0000-0000-000000000002');

  begin
    perform public.acknowledge_milestones('d3000000-0000-0000-0000-000000000001', array[]::text[]);
    raise exception 'Unexpected empty keys';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.acknowledge_milestones(
      'd3000000-0000-0000-0000-000000000001',
      array[repeat('a', 41)]
    );
    raise exception 'Unexpected long key';
  exception when invalid_parameter_value then null;
  end;
  begin
    insert into public.milestone_acknowledgements (user_id, challenge_id, milestone_key)
    values (
      'c3000000-0000-0000-0000-000000000001',
      'd3000000-0000-0000-0000-000000000001',
      'sneaky'
    );
    raise exception 'Unexpected direct write';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local request.jwt.claim.sub = 'c3000000-0000-0000-0000-000000000002';

do $$
begin
  assert (select count(*) = 0 from public.milestone_acknowledgements);
end;
$$;

set local request.jwt.claim.sub = 'c3000000-0000-0000-0000-000000000003';

do $$
begin
  begin
    perform public.acknowledge_milestones(
      'd3000000-0000-0000-0000-000000000001',
      array['first_entry']
    );
    raise exception 'Unexpected unapproved acknowledgement';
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
    perform public.acknowledge_milestones(
      'd3000000-0000-0000-0000-000000000001',
      array['first_entry']
    );
    raise exception 'Unexpected anonymous acknowledgement';
  exception when insufficient_privilege then null;
  end;
  begin
    select 1 from public.milestone_acknowledgements limit 1;
    raise exception 'Unexpected anonymous read';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;

do $$
declare
  fn text := 'public.acknowledge_milestones(uuid,text[])';
begin
  assert exists (select 1 from public.milestone_acknowledgements where milestone_key = 'first_entry');
  delete from public.challenges where id = 'd3000000-0000-0000-0000-000000000001';
  assert not exists (select 1 from public.milestone_acknowledgements
    where challenge_id = 'd3000000-0000-0000-0000-000000000001');

  assert (select relrowsecurity from pg_class
    where oid = 'public.milestone_acknowledgements'::regclass);
  assert (select count(*) = 1 from pg_policies
    where schemaname = 'public' and tablename = 'milestone_acknowledgements');
  assert has_table_privilege('authenticated', 'public.milestone_acknowledgements', 'SELECT');
  assert not has_table_privilege('authenticated', 'public.milestone_acknowledgements',
    'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER');
  assert not has_table_privilege('anon', 'public.milestone_acknowledgements',
    'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER');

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
end;
$$;

rollback;
