begin;

do $$
declare
  demo_user constant uuid := '11111111-1111-1111-1111-111111111111';
  second_user constant uuid := '22222222-2222-2222-2222-222222222222';
  demo_skill constant uuid := '10000000-0000-0000-0000-000000000001';
  other_skill constant uuid := '30000000-0000-0000-0000-000000000001';
  test_skill uuid;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data
  ) values (
    '00000000-0000-0000-0000-000000000000', second_user,
    'authenticated', 'authenticated', 'rls-test@example.com',
    '$2a$10$7EqJtq98hPqEX7fNZaFWoO.Lf6fLQwq8tqZr5MwxEjC87lNXnr7uK', now(),
    '{"provider":"email","providers":["email"]}', '{}'
  );

  if not exists (select 1 from public.user_preferences where user_id = second_user) then
    raise exception 'preferences trigger did not create a row';
  end if;

  insert into public.skills (id, user_id, name, color)
  values (other_skill, second_user, 'Private skill', '#123456');

  insert into public.practice_sessions (user_id, skill_id, duration_minutes, practice_date)
  values (second_user, other_skill, 99, '2026-01-15');

  insert into public.practice_sessions (user_id, skill_id, duration_minutes, practice_date)
  values
    (demo_user, demo_skill, 30, '2026-01-15'),
    (demo_user, demo_skill, 45, '2026-01-15'),
    (demo_user, '10000000-0000-0000-0000-000000000002', 20, '2026-01-15');

  insert into public.skills (user_id, name, color)
  values (demo_user, '  Trimmed skill  ', '#abcdef')
  returning id into test_skill;

  if (select name from public.skills where id = test_skill) <> 'Trimmed skill' then
    raise exception 'skill name was not trimmed';
  end if;

  update public.user_preferences set timezone = 'Pacific/Kiritimati' where user_id = demo_user;
  insert into public.practice_sessions (user_id, skill_id, duration_minutes, practice_date)
  values (demo_user, demo_skill, 1, (now() at time zone 'Pacific/Kiritimati')::date);

  begin
    insert into public.practice_sessions (user_id, skill_id, duration_minutes, practice_date)
    values (demo_user, demo_skill, 1, (now() at time zone 'Pacific/Kiritimati')::date + 1);
    raise exception 'future date check was not enforced in Pacific/Kiritimati';
  exception when raise_exception then null;
  end;

  begin
    update public.user_preferences set timezone = 'Not/A_Timezone' where user_id = demo_user;
    raise exception 'invalid timezone check was not enforced';
  exception when raise_exception then null;
  end;

  update public.user_preferences set timezone = 'America/New_York' where user_id = demo_user;

  begin
    insert into public.skills (user_id, name, color) values (demo_user, 'spanish', '#123456');
    raise exception 'case-insensitive skill name check was not enforced';
  exception when unique_violation then null;
  end;

  begin
    insert into public.skills (user_id, name, color) values (demo_user, '', '#123456');
    raise exception 'empty skill name check was not enforced';
  exception when check_violation then null;
  end;

  begin
    insert into public.skills (user_id, name, color, goal_type) values (demo_user, 'Partial goal', '#123456', 'weekly');
    raise exception 'paired goal check was not enforced';
  exception when check_violation then null;
  end;

  begin
    insert into public.skills (user_id, name, color, goal_type, goal_target_hours)
    values (demo_user, 'Impossible weekly goal', '#123456', 'weekly', 169);
    raise exception 'weekly goal limit was not enforced';
  exception when check_violation then null;
  end;

  begin
    insert into public.practice_sessions (user_id, skill_id, duration_minutes, practice_date)
    values (demo_user, other_skill, 1, (now() at time zone 'America/New_York')::date);
    raise exception 'cross-user skill reference was not rejected';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.practice_sessions (user_id, skill_id, duration_minutes, practice_date)
    values (demo_user, demo_skill, 1, (now() at time zone 'America/New_York')::date + 1);
    raise exception 'future practice date was not rejected';
  exception when raise_exception then null;
  end;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

do $$
begin
  if (select count(*) from public.skills) <> 7 then
    raise exception 'RLS exposed another user skills';
  end if;
  if exists (select 1 from public.user_preferences where user_id = '22222222-2222-2222-2222-222222222222') then
    raise exception 'RLS exposed another user preferences';
  end if;
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'heatmap_daily_skill_activity'
      and column_name in ('notes', 'user_id')
  ) then
    raise exception 'heatmap view exposed private session fields';
  end if;
  if not exists (
    select 1
    from public.heatmap_daily_skill_activity
    where practice_date = '2026-01-15'
      and skill_id = '10000000-0000-0000-0000-000000000001'
      and skill_name = 'Spanish'
      and skill_color = '#059669'
      and total_minutes = 75
      and session_count = 2
  ) then
    raise exception 'heatmap view did not aggregate same-day skill activity';
  end if;
  if not exists (
    select 1
    from public.heatmap_daily_skill_activity
    where practice_date = '2026-01-15'
      and skill_id = '10000000-0000-0000-0000-000000000002'
      and total_minutes = 20
      and session_count = 1
  ) then
    raise exception 'heatmap view did not keep multiple skills separate on one date';
  end if;
  if exists (
    select 1 from public.heatmap_daily_skill_activity
    where skill_id = '30000000-0000-0000-0000-000000000001'
  ) then
    raise exception 'heatmap view exposed another user activity';
  end if;
  if (select count(*) from public.dashboard_skill_summaries) <> 7 then
    raise exception 'summary view did not scope results to the authenticated owner';
  end if;
  if not exists (
    select 1
    from public.dashboard_skill_summaries
    where skill_id = '10000000-0000-0000-0000-000000000001'
      and session_count = 17
      and total_hours = 641::numeric / 60
      and current_streak = 0
      and longest_streak = 8
      and streak_status = 'broken'
  ) then
    raise exception 'summary view did not return correct dashboard metrics';
  end if;
  if not exists (
    select 1
    from public.dashboard_overall_streak_summaries
    where current_streak = 0
      and longest_streak = 8
      and streak_status = 'broken'
  ) then
    raise exception 'overall streak view did not return correct metrics';
  end if;
end;
$$;

rollback;
