-- Run once in the Neon SQL editor, then refresh the Data API schema cache.
-- Every table has row-level security: a signed-in user only sees their own rows.

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  color text not null default '#059669' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  goal_type text check (goal_type in ('weekly', 'total')),
  goal_hours numeric(6,1) check (goal_hours > 0),
  created_at timestamptz not null default now(),
  check ((goal_type is null) = (goal_hours is null)),
  unique (id, user_id)
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  skill_id uuid not null,
  duration_minutes integer not null check (duration_minutes between 1 and 1440),
  practiced_on date not null,
  notes text check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- a session can only point at a skill owned by the same user
  foreign key (skill_id, user_id) references public.skills (id, user_id) on delete cascade
);

create table public.preferences (
  user_id text primary key default auth.user_id(),
  theme text not null default 'system' check (theme in ('system', 'light', 'dark'))
);

create index skills_user_idx on public.skills (user_id);
create index sessions_user_date_idx on public.sessions (user_id, practiced_on);
create index sessions_user_skill_date_idx on public.sessions (user_id, skill_id, practiced_on);

alter table public.skills enable row level security;
alter table public.sessions enable row level security;
alter table public.preferences enable row level security;

create policy own_skills on public.skills for all to authenticated
  using (user_id = auth.user_id()) with check (user_id = auth.user_id());
create policy own_sessions on public.sessions for all to authenticated
  using (user_id = auth.user_id()) with check (user_id = auth.user_id());
create policy own_preferences on public.preferences for all to authenticated
  using (user_id = auth.user_id()) with check (user_id = auth.user_id());

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.skills, public.sessions, public.preferences to authenticated;

-- How many AI summaries were asked for today (UTC). Everyone shares one free credit, so there is
-- a limit per person and one for all. Nobody can read or change this table: only the function does.
create table public.summary_requests (
  user_id text not null,
  day date not null,
  asked integer not null default 1,
  primary key (user_id, day)
);
alter table public.summary_requests enable row level security;
revoke all on public.summary_requests from public, authenticated;

-- Counts one more request, unless that is too many. Says 'ok', or whose limit was reached: 'person' or 'everyone'.
create function public.claim_summary() returns text
  language plpgsql security definer set search_path = '' as $$
declare
  me text := auth.user_id();
  today date := (now() at time zone 'utc')::date;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  perform pg_advisory_xact_lock(hashtext('claim_summary')); -- one at a time, so a burst can't slip past
  delete from public.summary_requests where day < today;
  if (select asked from public.summary_requests where user_id = me) >= 3 then
    return 'person';
  end if;
  if (select sum(asked) from public.summary_requests) >= 40 then
    return 'everyone';
  end if;
  insert into public.summary_requests as r (user_id, day) values (me, today)
    on conflict (user_id, day) do update set asked = r.asked + 1;
  return 'ok';
end $$;
revoke execute on function public.claim_summary() from public;
grant execute on function public.claim_summary() to authenticated;
