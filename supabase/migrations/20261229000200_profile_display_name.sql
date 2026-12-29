-- Narrow profile write command. Direct table writes stay revoked.
create function public.update_profile_display_name(p_display_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_name text := nullif(
    btrim(regexp_replace(coalesce(p_display_name, ''), '[[:space:]]+', ' ', 'g')),
    ''
  );
  v_saved text;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;

  if v_name is not null and char_length(v_name) > 80 then
    raise exception 'Display name is too long' using errcode = '22023';
  end if;

  update public.profiles
  set display_name = v_name
  where id = v_user_id
  returning display_name into v_saved;

  if not found and v_name is not null then
    insert into public.profiles (id, display_name, preferred_currency, timezone)
    values (v_user_id, v_name, 'INR', 'Asia/Kolkata')
    returning display_name into v_saved;
  end if;

  return jsonb_build_object('status', 'updated', 'display_name', v_saved);
end;
$$;

revoke all on function public.update_profile_display_name(text) from public, anon, authenticated;
grant execute on function public.update_profile_display_name(text) to authenticated;
