create view public.dashboard_skill_summaries
with (security_invoker = true)
as
select
  skills.id as skill_id,
  coalesce(sum(practice_sessions.duration_minutes), 0)::numeric / 60 as total_hours,
  count(practice_sessions.id)::integer as session_count,
  coalesce(
    (
      select count(*)::integer
      from (
        select practice_date,
          practice_date - row_number() over (order by practice_date desc)::integer as streak_group
        from (
          select distinct sessions.practice_date
          from public.practice_sessions as sessions
          where sessions.user_id = skills.user_id and sessions.skill_id = skills.id
        ) as session_days
      ) as grouped_days
      where grouped_days.streak_group = (
        select today.practice_date - 1
        from (
          select distinct sessions.practice_date
          from public.practice_sessions as sessions
          where sessions.user_id = skills.user_id and sessions.skill_id = skills.id
        ) as today
        where today.practice_date = (
          now() at time zone coalesce(
            (select timezone from public.user_preferences where user_id = skills.user_id),
            'UTC'
          )
        )::date
      )
    ),
    0
  ) as current_streak
from public.skills as skills
left join public.practice_sessions
  on practice_sessions.user_id = skills.user_id and practice_sessions.skill_id = skills.id
group by skills.id, skills.user_id;

grant select on public.dashboard_skill_summaries to authenticated;
