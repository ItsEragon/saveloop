-- Archive completed challenges and cap per-user challenge creation.
create function public.set_challenge_archived(
  p_challenge_id uuid,
  p_archived boolean,
  p_expected_revision bigint
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_challenge public.challenges%rowtype;
  v_entries integer;
  v_was_active boolean := false;
  v_fallback uuid;
begin
  if v_user_id is null or not exists (
    select 1 from public.beta_admissions
    where user_id = v_user_id and revoked_at is null
  ) then
    raise exception 'Not admitted' using errcode = '42501';
  end if;
  if p_challenge_id is null or p_archived is null or p_expected_revision is null
    or p_expected_revision < 0 then
    raise exception 'Invalid archive request' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(hashtext(v_user_id::text)::bigint);
  select * into v_challenge
  from public.challenges
  where id = p_challenge_id and user_id = v_user_id
  for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_challenge.revision <> p_expected_revision then
    return jsonb_build_object('status', 'conflict', 'challenge_revision', v_challenge.revision);
  end if;

  if p_archived then
    if v_challenge.archived_at is not null then
      return jsonb_build_object(
        'status', 'updated',
        'archived_at', v_challenge.archived_at,
        'active_challenge_id', (
          select active_challenge_id from public.profiles where id = v_user_id
        )
      );
    end if;
    select count(*) into v_entries
    from public.savings_entries where challenge_id = v_challenge.id;
    if v_entries < v_challenge.slot_count then
      return jsonb_build_object(
        'status', 'not_completed',
        'challenge_revision', v_challenge.revision
      );
    end if;
    select exists (
      select 1 from public.profiles
      where id = v_user_id and active_challenge_id = v_challenge.id
    ) into v_was_active;
  elsif v_challenge.archived_at is null then
    return jsonb_build_object(
      'status', 'updated',
      'archived_at', null,
      'active_challenge_id', (
        select active_challenge_id from public.profiles where id = v_user_id
      )
    );
  end if;

  update public.challenges
  set archived_at = case when p_archived then statement_timestamp() else null end,
      revision = revision + 1
  where id = v_challenge.id
  returning * into v_challenge;

  if p_archived and v_was_active then
    select id into v_fallback
    from public.challenges
    where user_id = v_user_id and id <> v_challenge.id and archived_at is null
    order by created_at desc, id desc
    limit 1;
    update public.profiles
    set active_challenge_id = v_fallback
    where id = v_user_id;
  end if;

  return jsonb_build_object(
    'status', 'updated',
    'archived_at', v_challenge.archived_at,
    'active_challenge_id', (
      select active_challenge_id from public.profiles where id = v_user_id
    )
  );
end;
$$;

create function private.guard_challenge_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (
    select count(*) from public.challenges where user_id = new.user_id
  ) >= 50 then
    raise exception 'Challenge limit reached' using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger challenge_limit
  before insert on public.challenges
  for each row execute function private.guard_challenge_limit();

revoke all on function public.set_challenge_archived(uuid, boolean, bigint) from public, anon, authenticated;
grant execute on function public.set_challenge_archived(uuid, boolean, bigint) to authenticated;
revoke all on function private.guard_challenge_limit() from public, anon, authenticated;
