-- All writes are synthetic and confined to the runner's disposable databases.
set plpgsql.check_asserts = on;
set timezone = 'UTC';

create function pg_temp.reject(command text, expected text default '23514')
returns void language plpgsql as $$
begin
  begin
    execute command;
  exception when others then
    if sqlstate = expected then return; end if;
    raise;
  end;
  raise exception 'Expected SQLSTATE % for %', expected, command;
end;
$$;

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002');

insert into profiles (id, preferred_currency, timezone)
  select id, 'INR', 'Asia/Kolkata' from auth.users;

-- A past deadline also exercises late completion.
insert into challenges (user_id, name, template_key, template_version, currency,
  currency_exponent, timezone, start_date, end_date, minimum_amount_minor,
  increment_minor, slot_count, origin_key)
select id, 'First', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
  current_date - 400, current_date - 36, 100, 100, 365, 'initial'
from auth.users;

create function pg_temp.sample(code text, zone text, day_one date)
returns uuid language sql as $$
  insert into challenges (user_id, name, template_key, template_version, currency,
    currency_exponent, timezone, start_date, end_date, minimum_amount_minor,
    increment_minor, slot_count)
  values ('00000000-0000-0000-0000-000000000001', 'Another', 'standard', 1,
    code, 2, zone, day_one, day_one + 364, 100, 100, 365)
  returning id;
$$;

do $$
declare
  first_id uuid;
  second_id uuid;
  future_id uuid;
  east_id uuid;
  west_id uuid;
  invalid text;
  command text;
  app_role text;
  rel text;
  operation text;
begin
  select id into strict first_id from challenges where user_id = '00000000-0000-0000-0000-000000000001';
  select id into strict second_id from challenges where id <> first_id;
  assert (select count(*) = 0 from savings_entries);
  assert (select bool_and(revision = 0) from challenges);

  perform pg_temp.reject('insert into profiles (id, preferred_currency, timezone)
    values (gen_random_uuid(), ''USD'', ''UTC'')', '23503');
  perform pg_temp.reject('insert into profiles select * from profiles', '23505');
  perform pg_temp.reject('update profiles set timezone = ''Invalid/Zone''');
  perform pg_temp.reject('update profiles set preferred_currency = ''XYZ''');
  perform pg_temp.reject('select pg_temp.sample(''XYZ'', ''UTC'', current_date)');
  perform pg_temp.reject('select pg_temp.sample(''USD'', ''+05:30'', current_date)');

  perform pg_temp.sample('USD', 'America/New_York', date '2024-01-01');
  assert (select end_date = date '2024-12-30' from challenges where currency = 'USD');
  perform pg_temp.sample('EUR', 'Europe/Paris', current_date);
  future_id := pg_temp.sample('GBP', 'Europe/London', current_date + 5);
  perform pg_temp.reject(format('insert into savings_entries(challenge_id,slot_number)
    values (%L,1)',future_id));

  -- Clone with one invalid input at a time, without hitting an unrelated unique key.
  foreach invalid in array array[
    'name = ''   ''', 'currency_exponent = 0', 'template_version = 0',
    'template_key = ''custom''', 'end_date = start_date - 1', 'end_date = start_date + 365',
    'slot_count = 366', 'minimum_amount_minor = 0', 'increment_minor = -1', 'revision = -1'
  ] loop
    create temp table candidate as select * from challenges where id = first_id;
    update candidate set id = gen_random_uuid(), origin_key = null;
    execute 'update candidate set ' || invalid;
    perform pg_temp.reject('insert into challenges select * from candidate');
    drop table pg_temp.candidate;
  end loop;
  perform pg_temp.reject('update challenges set revision = -1');
  perform pg_temp.reject('update challenges set origin_key = ''changed''');
  create temp table duplicate as select * from challenges where id = first_id;
  update duplicate set id = gen_random_uuid();
  perform pg_temp.reject('insert into challenges select * from duplicate','23505');
  perform pg_temp.reject('update challenges set timezone = ''UTC''');
  perform pg_temp.reject('update challenges set currency = ''GBP'' where currency = ''INR''');
  perform pg_temp.reject('update challenges set user_id = gen_random_uuid()');
  perform pg_temp.reject('update challenges set start_date = start_date + 1, end_date = end_date + 1');
  perform pg_temp.reject('update challenges set increment_minor = 200');

  perform pg_temp.reject('insert into savings_entries(challenge_id,slot_number)
    values(gen_random_uuid(),1)', '23503');
  command := format('insert into savings_entries(challenge_id,slot_number,amount_minor)
    values (%L,', first_id);
  foreach invalid in array array['0,0)', '-1,100)', '366,36600)', '1,-1)', '1,101)'] loop
    perform pg_temp.reject(command || invalid);
  end loop;

  insert into savings_entries (challenge_id,slot_number,created_at,saved_on)
    select first_id,n,'2000-01-01','2000-01-01' from generate_series(1,365) n;
  assert (select count(*) = 365 and count(distinct amount_minor) = 365
    and min(amount_minor) = 100 and max(amount_minor) = 36500
    and sum(amount_minor) = 6679500
    and bool_and(amount_minor = slot_number * 100)
    and bool_and(created_at >= transaction_timestamp())
    and bool_and(saved_on = (created_at at time zone 'Asia/Kolkata')::date)
    from savings_entries where challenge_id = first_id);
  perform pg_temp.reject(command || '1,100)', '23505');
  perform pg_temp.reject('update savings_entries set id = gen_random_uuid()');
  perform pg_temp.reject('update savings_entries set saved_on = current_date');

  insert into savings_entries(challenge_id,slot_number) values (second_id,1);
  update challenges set archived_at = now() where id = second_id;
  perform pg_temp.reject(format('insert into savings_entries(challenge_id,slot_number)
    values (%L,2)',second_id));
  assert (select count(*) = 1 from savings_entries where challenge_id = second_id);
  -- Same UTC instant, different local dates. This catches a trigger using current_date.
  east_id := pg_temp.sample('USD', 'Pacific/Kiritimati', current_date - 2);
  west_id := pg_temp.sample('USD', 'Pacific/Honolulu', current_date - 2);
  insert into savings_entries(challenge_id, slot_number) values (east_id, 1), (west_id, 1);
  assert (select bool_and(e.saved_on = (e.created_at at time zone c.timezone)::date)
    from savings_entries e join challenges c on c.id = e.challenge_id
    where c.id in (east_id, west_id));
  delete from challenges where id in (east_id, west_id);
  assert not exists (select from savings_entries where challenge_id in (east_id, west_id));

  assert (timestamptz '2028-02-28 18:29:59+00' at time zone 'Asia/Kolkata')::date = date '2028-02-28';
  assert (timestamptz '2028-02-28 18:30:00+00' at time zone 'Asia/Kolkata')::date = date '2028-02-29';

  foreach rel in array array['profiles','challenges','savings_entries','beta_admissions'] loop
    assert (select relrowsecurity from pg_class where oid = rel::regclass);
    assert (select count(*) = 1 from pg_policies where schemaname = 'public' and tablename = rel);
    assert not has_table_privilege('anon', rel, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER');
    assert has_table_privilege('authenticated', rel, 'SELECT');
    assert not has_table_privilege('authenticated', rel, 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER');
  end loop;
  assert (select relrowsecurity from pg_class where oid = 'private.admission_events'::regclass);
  assert not exists (select from pg_policies where schemaname = 'private' and tablename = 'admission_events');
  foreach app_role in array array['anon','authenticated'] loop
    assert not has_table_privilege(app_role, 'private.admission_events',
      'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER');
    assert not has_schema_privilege(app_role, 'private', 'USAGE');
    assert not has_function_privilege(app_role, 'public.guard_savings_entry()', 'EXECUTE');
    assert not has_function_privilege(app_role, 'public.guard_challenge_snapshot()', 'EXECUTE');
    assert not has_function_privilege(app_role, 'public.validate_savings_timezone()', 'EXECUTE');
    assert not has_function_privilege(app_role, 'private.record_admission_event()', 'EXECUTE');
  end loop;
  assert has_function_privilege('authenticated', 'public.is_admitted()', 'EXECUTE');
  assert not has_function_privilege('anon', 'public.is_admitted()', 'EXECUTE');
  assert (select count(*) = 8 from pg_indexes where schemaname='public'
    and tablename in ('profiles','challenges','savings_entries'));
  assert exists(select from pg_indexes where indexname='profiles_active_challenge');
  assert exists(select from pg_indexes where indexname='challenges_owner_history'
    and indexdef like '%(user_id, created_at DESC, id DESC)');
  assert exists(select from pg_indexes where indexname='savings_entries_history'
    and indexdef like '%(challenge_id, saved_on DESC, created_at DESC, id DESC)');
end;
$$;

analyze challenges;
analyze savings_entries;
select id as challenge from challenges where origin_key = 'initial'
  order by user_id limit 1 \gset
explain (analyze, costs off, timing off, summary off)
  select id, saved_on from savings_entries where challenge_id = :'challenge'
  order by saved_on desc, created_at desc, id desc limit 25;
explain (analyze, costs off, timing off, summary off)
  select id from challenges where user_id = '00000000-0000-0000-0000-000000000001'
  order by created_at desc, id desc limit 5;

do $$
begin
  delete from challenges where user_id = '00000000-0000-0000-0000-000000000002';
  assert (select count(*) = 365 from savings_entries);
  delete from auth.users where id = '00000000-0000-0000-0000-000000000001';
  assert not exists(select from savings_entries);
  assert not exists(select from challenges);
  assert (select count(*) = 1 from profiles);
end;
$$;
