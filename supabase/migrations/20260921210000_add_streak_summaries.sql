-- Keep the account-creation trigger as the preference source. This only repairs
-- accounts created before that trigger existed.
insert into public.user_preferences (user_id)
select users.id
from auth.users as users
left join public.user_preferences as preferences on preferences.user_id = users.id
where preferences.user_id is null;

drop view public.dashboard_skill_summaries;

create view public.dashboard_skill_summaries
with (security_invoker = true)
as
select
  skills.id as skill_id,
  coalesce(sum(practice_sessions.duration_minutes), 0)::numeric / 60 as total_hours,
  count(practice_sessions.id)::integer as session_count,
  case
    when streaks.latest_practice_date = timezone_today.today then streaks.latest_run_days
    when streaks.latest_practice_date = timezone_today.today - 1 then streaks.latest_run_days
    else 0
  end as current_streak,
  coalesce(streaks.longest_streak, 0) as longest_streak,
  case
    when streaks.latest_practice_date is null then 'none'
    when streaks.latest_practice_date = timezone_today.today then 'active'
    when streaks.latest_practice_date = timezone_today.today - 1 then 'at-risk'
    else 'broken'
  end as streak_status
from public.skills as skills
left join public.user_preferences as preferences on preferences.user_id = skills.user_id
cross join lateral (
  select (now() at time zone coalesce(preferences.timezone, 'UTC'))::date as today
) as timezone_today
left join public.practice_sessions
  on practice_sessions.user_id = skills.user_id and practice_sessions.skill_id = skills.id
left join lateral (
  with session_days as (
    select distinct sessions.practice_date
    from public.practice_sessions as sessions
    where sessions.user_id = skills.user_id and sessions.skill_id = skills.id
  ), grouped_days as (
    select
      practice_date,
      practice_date - row_number() over (order by practice_date)::integer as streak_group
    from session_days
  ), runs as (
    select
      max(practice_date) as run_end,
      count(*)::integer as run_days
    from grouped_days
    group by streak_group
  )
  select
    max(run_end) as latest_practice_date,
    coalesce(max(run_days), 0)::integer as longest_streak,
    coalesce((array_agg(run_days order by run_end desc))[1], 0)::integer as latest_run_days
  from runs
) as streaks on true
group by skills.id, skills.user_id, streaks.latest_practice_date, streaks.latest_run_days,
  streaks.longest_streak, timezone_today.today;

create view public.dashboard_overall_streak_summaries
with (security_invoker = true)
as
select
  case
    when streaks.latest_practice_date = timezone_today.today then streaks.latest_run_days
    when streaks.latest_practice_date = timezone_today.today - 1 then streaks.latest_run_days
    else 0
  end as current_streak,
  coalesce(streaks.longest_streak, 0) as longest_streak,
  case
    when streaks.latest_practice_date is null then 'none'
    when streaks.latest_practice_date = timezone_today.today then 'active'
    when streaks.latest_practice_date = timezone_today.today - 1 then 'at-risk'
    else 'broken'
  end as streak_status
from public.user_preferences as preferences
cross join lateral (
  select (now() at time zone preferences.timezone)::date as today
) as timezone_today
left join lateral (
  with session_days as (
    select distinct sessions.practice_date
    from public.practice_sessions as sessions
    where sessions.user_id = preferences.user_id
  ), grouped_days as (
    select
      practice_date,
      practice_date - row_number() over (order by practice_date)::integer as streak_group
    from session_days
  ), runs as (
    select
      max(practice_date) as run_end,
      count(*)::integer as run_days
    from grouped_days
    group by streak_group
  )
  select
    max(run_end) as latest_practice_date,
    coalesce(max(run_days), 0)::integer as longest_streak,
    coalesce((array_agg(run_days order by run_end desc))[1], 0)::integer as latest_run_days
  from runs
) as streaks on true;

grant select on public.dashboard_skill_summaries to authenticated;
grant select on public.dashboard_overall_streak_summaries to authenticated;
