-- Phase 1.4: no application role has access until admission policies are ready.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_currency text not null check (preferred_currency in ('INR','USD','EUR','GBP')),
  timezone text not null,
  locale text,
  created_at timestamptz not null default statement_timestamp()
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (name ~ '[^[:space:]]'),
  template_key text not null check (template_key = 'standard'),
  template_version integer not null check (template_version = 1),
  currency text not null check (currency in ('INR','USD','EUR','GBP')),
  currency_exponent smallint not null check (currency_exponent = 2),
  timezone text not null,
  start_date date not null check (isfinite(start_date)),
  end_date date not null check (isfinite(end_date) and end_date = start_date + 364),
  minimum_amount_minor bigint not null check (minimum_amount_minor = 100),
  increment_minor bigint not null check (increment_minor = 100),
  slot_count integer not null check (slot_count = 365),
  origin_key text check (origin_key ~ '[^[:space:]]'),
  revision bigint not null default 0 check (revision >= 0),
  archived_at timestamptz,
  created_at timestamptz not null default statement_timestamp(),
  unique (user_id, origin_key)
);

create table public.savings_entries (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  slot_number integer not null check (slot_number > 0),
  amount_minor bigint not null check (amount_minor > 0),
  saved_on date not null,
  created_at timestamptz not null default statement_timestamp(),
  unique (challenge_id, slot_number)
);

create index challenges_owner_history on public.challenges
  (user_id, created_at desc, id desc);
create index savings_entries_history on public.savings_entries
  (challenge_id, saved_on desc, created_at desc, id desc);

alter table public.profiles enable row level security;
alter table public.challenges enable row level security;
alter table public.savings_entries enable row level security;
revoke all on public.profiles, public.challenges, public.savings_entries
  from public, anon, authenticated;

-- A named zone retains historical and daylight-saving rules. Reject raw offsets.
create function public.validate_savings_timezone() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (
    select 1 from pg_catalog.pg_timezone_names
    where name = new.timezone and (name = 'UTC' or name like '%/%')
      and name not like 'posix/%' and name not like 'right/%'
  ) then
    raise exception 'Invalid time zone' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger profile_timezone before insert or update of timezone on public.profiles
  for each row execute function public.validate_savings_timezone();
create trigger challenge_timezone before insert on public.challenges
  for each row execute function public.validate_savings_timezone();

-- Only the display name, revision and archive time may change.
create function public.guard_challenge_snapshot() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if (new.id, new.user_id, new.template_key, new.template_version, new.currency,
      new.currency_exponent, new.timezone, new.start_date, new.end_date,
      new.minimum_amount_minor, new.increment_minor, new.slot_count,
      new.origin_key, new.created_at)
     is distinct from
     (old.id, old.user_id, old.template_key, old.template_version, old.currency,
      old.currency_exponent, old.timezone, old.start_date, old.end_date,
      old.minimum_amount_minor, old.increment_minor, old.slot_count,
      old.origin_key, old.created_at) then
    raise exception 'Challenge snapshot is immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger challenge_snapshot before update on public.challenges
  for each row execute function public.guard_challenge_snapshot();

create function public.guard_savings_entry() returns trigger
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

  new.created_at := clock_timestamp();
  new.saved_on := (new.created_at at time zone parent.timezone)::date;
  if parent.archived_at is not null or new.saved_on < parent.start_date then
    raise exception 'Challenge is archived or has not started' using errcode = '23514';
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

create trigger savings_entry_guard before insert or update on public.savings_entries
  for each row execute function public.guard_savings_entry();

revoke execute on function public.validate_savings_timezone(),
  public.guard_challenge_snapshot(), public.guard_savings_entry()
  from public, anon, authenticated;
