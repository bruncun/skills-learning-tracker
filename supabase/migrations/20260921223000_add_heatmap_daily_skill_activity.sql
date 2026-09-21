create view public.heatmap_daily_skill_activity
with (security_invoker = true)
as
select
  practice_sessions.practice_date,
  skills.id as skill_id,
  skills.name as skill_name,
  skills.color as skill_color,
  sum(practice_sessions.duration_minutes)::integer as total_minutes,
  count(practice_sessions.id)::integer as session_count
from public.practice_sessions
join public.skills
  on skills.user_id = practice_sessions.user_id
  and skills.id = practice_sessions.skill_id
group by practice_sessions.practice_date, skills.id, skills.name, skills.color;

grant select on public.heatmap_daily_skill_activity to authenticated;
