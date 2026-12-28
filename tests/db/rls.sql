-- Synthetic role/claim checks. Run only against the disposable test database.
set plpgsql.check_asserts = on;
set timezone = 'UTC';

begin;

insert into auth.users (id) values
  ('10000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000003');

insert into public.profiles (id, display_name, preferred_currency, timezone) values
  ('10000000-0000-0000-0000-000000000001', 'Alice', 'INR', 'Asia/Kolkata'),
  ('10000000-0000-0000-0000-000000000002', 'Bob', 'USD', 'America/New_York');

insert into public.challenges (
  id, user_id, name, template_key, template_version, currency,
  currency_exponent, timezone, start_date, end_date, minimum_amount_minor,
  increment_minor, slot_count, origin_key
) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
   'Alice challenge', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
   current_date - 400, current_date - 36, 100, 100, 365, 'a'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002',
   'Bob challenge', 'standard', 1, 'USD', 2, 'America/New_York',
   current_date - 400, current_date - 36, 100, 100, 365, 'b');

insert into public.savings_entries (challenge_id, slot_number) values
  ('20000000-0000-0000-0000-000000000001', 1),
  ('20000000-0000-0000-0000-000000000002', 1);

insert into public.beta_admissions (user_id) values
  ('10000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000002');

do $$
declare
  user_a constant uuid := '10000000-0000-0000-0000-000000000001';
  user_b constant uuid := '10000000-0000-0000-0000-000000000002';
begin
  assert (select count(*) = 2 from private.admission_events);
  assert (select count(*) = 1 from private.admission_events where user_id = user_a and action = 'approved');
  assert (select count(*) = 1 from private.admission_events where user_id = user_b and action = 'approved');
  assert (select bool_and(db_role = current_user) from private.admission_events);
  begin
    insert into public.beta_admissions (user_id, admitted_at, revoked_at)
    values (user_b, statement_timestamp(), statement_timestamp() - interval '1 second');
    raise exception 'Unexpected admission with revocation before approval';
  exception when check_violation then null;
  end;
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';

do $$
declare
  user_a constant uuid := '10000000-0000-0000-0000-000000000001';
  user_b constant uuid := '10000000-0000-0000-0000-000000000002';
  user_c constant uuid := '10000000-0000-0000-0000-000000000003';
  challenge_a constant uuid := '20000000-0000-0000-0000-000000000001';
  challenge_b constant uuid := '20000000-0000-0000-0000-000000000002';
begin
  assert (select public.is_admitted());
  assert (select count(*) = 1 from public.beta_admissions);
  assert (select user_id = user_a from public.beta_admissions);
  assert (select count(*) = 1 from public.profiles);
  assert (select bool_and(id = user_a) from public.profiles);
  assert (select count(*) = 1 from public.challenges);
  assert (select bool_and(user_id = user_a and id = challenge_a) from public.challenges);
  assert (select count(*) = 1 from public.savings_entries);
  assert (select bool_and(challenge_id = challenge_a) from public.savings_entries);

  -- Guessing another tenant's identifiers returns no rows.
  assert (select count(*) = 0 from public.profiles where id = user_b);
  assert (select count(*) = 0 from public.challenges where user_id = user_b or id = challenge_b);
  assert (select count(*) = 0 from public.savings_entries where challenge_id = challenge_b);
  assert (select count(*) = 0 from public.beta_admissions where user_id = user_b);
  assert (select count(*) = 0 from public.beta_admissions where user_id = user_c);

  begin
    update public.profiles set display_name = 'changed' where id = user_a;
    raise exception 'Unexpected profile update';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.challenges (
      user_id, name, template_key, template_version, currency, currency_exponent,
      timezone, start_date, end_date, minimum_amount_minor, increment_minor, slot_count
    ) values (
      user_a, 'New', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
      current_date, current_date + 364, 100, 100, 365
    );
    raise exception 'Unexpected challenge insert';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.savings_entries where challenge_id = challenge_a;
    raise exception 'Unexpected entry delete';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.beta_admissions (user_id) values (user_c);
    raise exception 'Unexpected admission insert';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.beta_admissions set revoked_at = clock_timestamp() where user_id = user_a;
    raise exception 'Unexpected self-approval update';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from private.admission_events;
    raise exception 'Unexpected audit read';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';

do $$
declare
  user_a constant uuid := '10000000-0000-0000-0000-000000000001';
  user_b constant uuid := '10000000-0000-0000-0000-000000000002';
  challenge_a constant uuid := '20000000-0000-0000-0000-000000000001';
  challenge_b constant uuid := '20000000-0000-0000-0000-000000000002';
begin
  assert (select public.is_admitted());
  assert (select count(*) = 1 from public.beta_admissions);
  assert (select user_id = user_b from public.beta_admissions);
  assert (select count(*) = 1 from public.profiles);
  assert (select bool_and(id = user_b) from public.profiles);
  assert (select count(*) = 1 from public.challenges);
  assert (select bool_and(user_id = user_b and id = challenge_b) from public.challenges);
  assert (select count(*) = 1 from public.savings_entries);
  assert (select bool_and(challenge_id = challenge_b) from public.savings_entries);
  assert (select count(*) = 0 from public.profiles where id = user_a);
  assert (select count(*) = 0 from public.challenges where user_id = user_a or id = challenge_a);
  assert (select count(*) = 0 from public.savings_entries where challenge_id = challenge_a);
  assert (select count(*) = 0 from public.beta_admissions where user_id = user_a);
end;
$$;

reset role;
update public.beta_admissions
set revoked_at = clock_timestamp()
where user_id = '10000000-0000-0000-0000-000000000002';

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';

do $$
begin
  assert not (select public.is_admitted());
  assert (select count(*) = 0 from public.profiles);
  assert (select count(*) = 0 from public.challenges);
  assert (select count(*) = 0 from public.savings_entries);
  assert (select count(*) = 1 from public.beta_admissions);
  assert (select revoked_at is not null from public.beta_admissions);
end;
$$;

reset role;
update public.beta_admissions
set revoked_at = null
where user_id = '10000000-0000-0000-0000-000000000002';

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';

do $$
begin
  assert (select public.is_admitted());
  assert (select count(*) = 1 from public.profiles);
  assert (select count(*) = 1 from public.challenges);
  assert (select count(*) = 1 from public.savings_entries);
end;
$$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000003';

do $$
begin
  assert not (select public.is_admitted());
  assert (select count(*) = 0 from public.profiles);
  assert (select count(*) = 0 from public.challenges);
  assert (select count(*) = 0 from public.savings_entries);
  assert (select count(*) = 0 from public.beta_admissions);
end;
$$;

reset role;
set local role anon;
set local request.jwt.claim.sub = '';

do $$
declare
  rel text;
begin
  begin
    perform public.is_admitted();
    raise exception 'Unexpected anonymous is_admitted execute';
  exception when insufficient_privilege then null;
  end;
  foreach rel in array array['profiles', 'challenges', 'savings_entries', 'beta_admissions'] loop
    begin
      execute format('select 1 from public.%I limit 1', rel);
      raise exception 'Unexpected anonymous read of %', rel;
    exception when insufficient_privilege then null;
    end;
  end loop;
end;
$$;

reset role;

do $$
declare
  user_a constant uuid := '10000000-0000-0000-0000-000000000001';
  user_b constant uuid := '10000000-0000-0000-0000-000000000002';
  user_d constant uuid := '10000000-0000-0000-0000-000000000004';
begin
  assert (select count(*) = 4 from private.admission_events);
  assert (select count(*) = 1 from private.admission_events where user_id = user_a and action = 'approved');
  assert (select count(*) = 1 from private.admission_events where user_id = user_b and action = 'approved');
  assert (select count(*) = 1 from private.admission_events where user_id = user_b and action = 'revoked');
  assert (select count(*) = 1 from private.admission_events where user_id = user_b and action = 'reapproved');
  assert (select count(*) = 0 from private.admission_events where user_id = '10000000-0000-0000-0000-000000000003');

  insert into auth.users (id) values (user_d);
  insert into public.beta_admissions (user_id) values (user_d);
  delete from auth.users where id = user_d;
  assert not exists (select 1 from public.beta_admissions where user_id = user_d);
  assert exists (select 1 from private.admission_events where user_id = user_d and action = 'approved');
end;
$$;

rollback;
