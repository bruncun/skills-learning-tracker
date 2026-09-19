alter table public.skills
  drop constraint skills_goal_pair,
  add constraint skills_goal_pair check (
    (goal_type is null and goal_target_hours is null)
    or (
      goal_type = 'weekly'
      and goal_target_hours is not null
      and goal_target_hours between 0.25 and 168
    )
    or (
      goal_type = 'total'
      and goal_target_hours is not null
      and goal_target_hours between 0.25 and 10000
    )
  );
