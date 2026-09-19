create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  timezone text not null default 'UTC',
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  dashboard_layout jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color text not null,
  goal_type text,
  goal_target_hours numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint skills_name_length check (char_length(name) between 1 and 80),
  constraint skills_color_format check (color ~ '^#[0-9A-Fa-f]{6}$'),
  constraint skills_goal_pair check (
    (goal_type is null and goal_target_hours is null)
    or (
      goal_type in ('weekly', 'total')
      and goal_target_hours is not null
      and goal_target_hours > 0
    )
  ),
  constraint skills_user_id_id_unique unique (user_id, id)
);

create table public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  skill_id uuid not null,
  duration_minutes integer not null check (duration_minutes > 0),
  practice_date date not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint practice_sessions_skill_owner_fkey
    foreign key (user_id, skill_id) references public.skills (user_id, id) on delete cascade
);

create index skills_user_id_name_idx on public.skills (user_id, name);
create unique index skills_user_id_lower_name_key on public.skills (user_id, lower(name));
create index practice_sessions_user_id_practice_date_idx
  on public.practice_sessions (user_id, practice_date desc);
create index practice_sessions_user_id_skill_id_practice_date_idx
  on public.practice_sessions (user_id, skill_id, practice_date desc);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create function public.normalize_skill()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name = btrim(new.name);
  return new;
end;
$$;

create function public.validate_preference_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'timezone must be a valid IANA timezone';
  end if;
  return new;
end;
$$;

create function public.reject_future_practice_date()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  owner_timezone text;
begin
  select timezone into owner_timezone
  from public.user_preferences
  where user_id = new.user_id;

  if new.practice_date > (now() at time zone coalesce(owner_timezone, 'UTC'))::date then
    raise exception 'practice_date cannot be in the future in the owner timezone';
  end if;
  return new;
end;
$$;

create function public.create_user_preferences()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger user_preferences_validate_timezone
before insert or update of timezone on public.user_preferences
for each row execute function public.validate_preference_timezone();

create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();

create trigger skills_normalize_name
before insert or update of name on public.skills
for each row execute function public.normalize_skill();

create trigger skills_set_updated_at
before update on public.skills
for each row execute function public.set_updated_at();

create trigger practice_sessions_reject_future_date
before insert or update of practice_date, user_id on public.practice_sessions
for each row execute function public.reject_future_practice_date();

create trigger practice_sessions_set_updated_at
before update on public.practice_sessions
for each row execute function public.set_updated_at();

create trigger auth_user_create_preferences
after insert on auth.users
for each row execute function public.create_user_preferences();

alter table public.user_preferences enable row level security;
alter table public.skills enable row level security;
alter table public.practice_sessions enable row level security;

create policy "Users can select their preferences"
on public.user_preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert their preferences"
on public.user_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their preferences"
on public.user_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their preferences"
on public.user_preferences for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users can select their skills"
on public.skills for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert their skills"
on public.skills for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their skills"
on public.skills for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their skills"
on public.skills for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users can select their practice sessions"
on public.practice_sessions for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert their practice sessions"
on public.practice_sessions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their practice sessions"
on public.practice_sessions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their practice sessions"
on public.practice_sessions for delete to authenticated using ((select auth.uid()) = user_id);
