-- Narrow profile write command for default currency and time zone on new challenges.
create function public.update_profile_preferences(p_currency text, p_timezone text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_currency text := upper(btrim(coalesce(p_currency, '')));
  v_timezone text := btrim(coalesce(p_timezone, ''));
  v_saved public.profiles%rowtype;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;

  if v_currency not in ('INR', 'USD', 'EUR', 'GBP') then
    raise exception 'Unsupported currency' using errcode = '22023';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_timezone_names
    where name = v_timezone and (name = 'UTC' or name like '%/%')
      and name not like 'posix/%' and name not like 'right/%'
  ) then
    raise exception 'Invalid time zone' using errcode = '22023';
  end if;

  insert into public.profiles (id, preferred_currency, timezone)
  values (v_user_id, v_currency, v_timezone)
  on conflict (id) do update
    set preferred_currency = excluded.preferred_currency,
        timezone = excluded.timezone
  returning * into v_saved;

  return jsonb_build_object(
    'status', 'updated',
    'preferred_currency', v_saved.preferred_currency,
    'timezone', v_saved.timezone
  );
end;
$$;

revoke all on function public.update_profile_preferences(text, text) from public, anon, authenticated;
grant execute on function public.update_profile_preferences(text, text) to authenticated;
