"use client";

import { ArrowLeft, Check, Flame, Pencil, Plus, Timer as TimerIcon } from "lucide-react";
import { useRef, useState } from "react";
import type { Session, Skill } from "@/lib/data";
import { formatDuration } from "@/lib/duration";
import { friendlyDay, longDay } from "@/lib/format";
import { byMonth, byWeek, goalToSuggest, paceFor } from "@/lib/progress";
import { onPlainClick } from "@/lib/skill-url";
import { ofSkill, onDay, total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { nudgeFor } from "@/lib/coach";
import { AccountMenu } from "./account-menu";
import { CoachText } from "./coach-text";
import { Heatmap } from "./heatmap";
import { MonthCalendar } from "./month-calendar";
import { CountUp, useArriving } from "./motion";
import { Dock } from "./timer";
import { TopBar } from "./top-bar";
import { TrendChart } from "./trend-chart";
import { DayCount, Dot, EmptyCard, goalFor, GoalRing, Main, ROW, ScrollTile, Stat, tint } from "./parts";
import { ShowMore } from "./ui";
import type { ViewProps } from "./views";

/** Everything about one skill. The same page on phones and desktop, with a layout for each. */
export function SkillPage({ skill, ...props }: ViewProps & { skill: Skill }) {
  const { today, timer } = props;
  const own = ofSkill(props.sessions, skill.id);
  // the coach writes about the streak that "Practice next" shows
  const nudge = (props.suggestion?.skill.id === skill.id && props.coach.status === "ai" && props.coach.nudge) || nudgeFor(skill, own, today);
  const log = () => props.onLog(skill.id);
  const start = () => props.onStartTimer(skill.id);
  const back = onPlainClick(() => props.onOpenSkill(null));
  const timerButton = (className = "") => (
    <button type="button" className={`btn btn-quiet ${className}`} onClick={start}>
      <TimerIcon className="size-4" aria-hidden /> {timer?.skill.id === skill.id ? "Open timer" : "Start timer"}
    </button>
  );
  const logButton = (className = "") => (
    <button type="button" className={`btn btn-primary ${className}`} onClick={log}>
      <Plus className="size-4" aria-hidden /> Log session
    </button>
  );

  return (
    <div className={`md:pt-3 ${useArriving() ?? ""}`}>
      <div className="contents max-md:hidden">
        <TopBar {...props} onStart={start} onLog={log} />
      </div>
      <Main className={`@container mx-auto flex w-full max-w-wide flex-col gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:gap-4 md:py-4 lg:px-6 ${timer ? "pb-44" : "pb-28"}`}>
        <div className="flex items-center gap-2">
          <a href="?" onClick={back} aria-label="Back to dashboard" className="btn btn-quiet btn-icon"><ArrowLeft className="size-5" /></a>
          <h1 className="flex min-w-0 flex-1 items-center gap-2.5 text-xl font-semibold">
            <Dot color={skill.color} className="size-3.5" />
            <span data-mask="text" className="min-w-0 break-words">{skill.name}</span>
          </h1>
          {timerButton("max-md:hidden")}
          <button type="button" aria-label={`Edit ${skill.name}`} className="btn btn-quiet btn-icon" onClick={() => props.onEditSkill(skill)}>
            <Pencil className="size-4" />
          </button>
          <div className="md:hidden">
            <AccountMenu {...props} />
          </div>
        </div>

        {own.length === 0 ? (
          <>
            <Stats skill={skill} own={own} today={today} />
            <section className="card flex flex-col items-center gap-4 px-6 py-12 text-center">
              <p className="font-heading text-lg font-semibold">No sessions logged yet</p>
              <p className="max-w-sm text-text-secondary">Start the timer and practice, or log something you&apos;ve already done. Your trend, calendar and history will build up here.</p>
              <div className="hidden gap-3 md:flex">
                {timerButton()}
                {logButton()}
              </div>
            </section>
          </>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:gap-4 @min-[60rem]:grid-cols-12">
            <div className="grid grid-cols-1 gap-3 md:gap-4 @min-[42rem]:grid-cols-2 @min-[60rem]:col-span-4 @min-[60rem]:grid-cols-1 @min-[72rem]:col-span-3">
              <Stats skill={skill} own={own} today={today} nudge={nudge} />
              <Goal skill={skill} own={own} today={today} onEdit={() => props.onEditSkill(skill)} onSet={(hours) => props.onSetGoal(skill, hours)} />
            </div>
            <Trend skill={skill} own={own} today={today} coach={props.coach} className="@min-[60rem]:col-span-8 @min-[72rem]:col-span-5" />
            <section aria-label="Practice calendar" className="card hidden min-w-0 px-6 py-4 md:block @min-[60rem]:col-span-8">
              <Heatmap skills={[skill]} sessions={own} today={today} filterable={false} />
            </section>
            <History own={own} today={today} onOpen={props.onOpenSession} />
          </div>
        )}
      </Main>

      <Dock timer={timer}>
        <div className="glass grid grid-cols-2 gap-1.5 rounded-full p-1.5">
          {timerButton("btn-lg btn-pill")}
          {logButton("btn-lg btn-pill")}
        </div>
      </Dock>
    </div>
  );
}

function Stats({ skill, own, today, nudge }: { skill: Skill; own: Session[]; today: string; nudge?: string }) {
  const streak = streakFor(own, today);
  return (
    <section aria-label="Totals" className="card tinted flex flex-col justify-between gap-3 px-6 py-4" style={tint(skill.color)}>
      <div>
        <p className="text-sm font-semibold text-text-secondary">Total practice</p>
        <p className="font-heading text-3xl font-bold tabular-nums"><span data-mask="text" className="inline-block"><CountUp value={total(own)} as="duration" /></span></p>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
        <Stat term="Streak" note={streak.status === "at-risk" && <span className="font-semibold text-warning"> · at risk</span>}>
          <span className="inline-flex items-center gap-1.5">
            <Flame className={`size-4 ${streak.status === "broken" ? "text-text-tertiary" : "fill-streak text-streak"}`} aria-hidden />
            <span><DayCount days={streak.current} /></span>
          </span>
        </Stat>
        <Stat term="Best streak"><DayCount days={streak.longest} /></Stat>
        <Stat term="Sessions"><CountUp value={own.length} /></Stat>
        <Stat term="Average session">{own.length ? <CountUp value={Math.round(total(own) / own.length)} as="duration" /> : "–"}</Stat>
      </dl>
      {nudge && <p className="text-sm text-pretty! text-text-secondary"><span data-mask="text">{nudge}</span></p>}
    </section>
  );
}

function Trend({ skill, own, today, coach, className }: { skill: Skill; own: Session[]; today: string; coach: ViewProps["coach"]; className: string }) {
  const [unit, setUnit] = useState<"week" | "month">("week");
  const buckets = unit === "week" ? byWeek(own, today) : byMonth(own, today);
  // the current one isn't over, so it would drag the average down
  const past = buckets.slice(0, -1);
  const started = past.findIndex((b) => b.minutes > 0);
  const average = started < 0 ? 0 : Math.round(past.slice(started).reduce((sum, b) => sum + b.minutes, 0) / (past.length - started));
  const goal = unit === "week" && skill.goal_type === "weekly" && skill.goal_hours ? skill.goal_hours * 60 : undefined;

  return (
    <section aria-labelledby="trend-title" className={`card flex min-w-0 flex-col justify-between gap-5 px-6 py-4 ${className}`}>
      <div className=" flex items-start justify-between gap-3">
        <div>
          <h2 id="trend-title" className="text-lg font-medium">Trend</h2>
          <p className="text-sm text-text-secondary">
            <span data-mask="text">{average ? `${formatDuration(average)} a ${unit} on average` : `Your first ${unit}s will show here`}</span>
          </p>
        </div>
        <fieldset className="flex shrink-0 rounded-xl bg-rest p-1">
          <legend className="sr-only">Show practice by</legend>
          {(["week", "month"] as const).map((value) => (
            <label key={value} className="flex min-h-9 cursor-pointer items-center rounded-lg px-3 text-sm font-medium text-text-secondary has-checked:bg-raised has-checked:picked has-checked:text-text-primary has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-accent">
              <input type="radio" name="trend" className="sr-only" checked={unit === value} onChange={() => setUnit(value)} />
              {value === "week" ? "Weeks" : "Months"}
            </label>
          ))}
        </fieldset>
      </div>
      <TrendChart key={unit} buckets={buckets} unit={unit} color={skill.color} goal={goal} />
      {coach.patterns[skill.id] && <CoachText coach={coach} room="min-h-[3lh] @min-[42rem]:min-h-[2lh]">{coach.patterns[skill.id]}</CoachText>}
    </section>
  );
}

function Goal({ skill, own, today, onEdit, onSet }: { skill: Skill; own: Session[]; today: string; onEdit: () => void; onSet: (hours: number) => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  const suggested = goalToSuggest(own, today);
  const goal = goalFor(skill, own, today);
  const pace = paceFor(skill, own, today);
  return (
    <section aria-labelledby="goal-title" className="card flex flex-col gap-3 px-6 py-4">
      <h2 id="goal-title" ref={title} tabIndex={-1} className="text-lg font-medium outline-none">{skill.goal_type === "weekly" ? "Weekly goal" : "Goal"}</h2>
      {goal && pace ? (
        <div className="my-auto flex items-center gap-4">
          <GoalRing goal={goal} color={skill.color} size="size-16 text-sm" />
          <div className="min-w-0">
            <p className="font-semibold"><span data-mask="text">{goal.text}</span></p>
            <p className={`flex items-center gap-1 text-sm font-semibold ${pace.status === "reached" || pace.status === "on-pace" ? "text-accent" : pace.status === "behind" ? "text-warning" : "text-text-secondary"}`}>
              <span data-mask="text" className="inline-flex items-center gap-1">
                {pace.status === "reached" && <Check className="size-4" strokeWidth={3} aria-hidden />}
                {pace.label}
              </span>
            </p>
            <p className="mt-1 text-sm text-text-secondary"><span data-mask="text">{pace.text}</span></p>
          </div>
        </div>
      ) : (
        <div className="my-auto flex flex-col items-start gap-3">
          <p className="text-sm text-text-secondary">
            {suggested ? `Lately you practice about ${formatDuration(suggested * 60)} a week. Make that your goal?` : "Aim for a few hours a week, or a big total to grow into."}
          </p>
          <div className="flex flex-wrap gap-2">
            {suggested && (
              <button
                type="button"
                className="btn btn-quiet btn-sm"
                onClick={() => {
                  onSet(suggested);
                  title.current?.focus(); // this button goes away
                }}
              >
                Set this goal
              </button>
            )}
            <button type="button" className="btn btn-quiet btn-sm" onClick={onEdit}>{suggested ? "Choose another" : "Set a goal"}</button>
          </div>
        </div>
      )}
    </section>
  );
}

function History({ own, today, onOpen }: { own: Session[]; today: string; onOpen: (session: Session) => void }) {
  const [shown, setShown] = useState(12);
  const [day, setDay] = useState<string | null>(null);
  const picked = day ? onDay(own, day) : own;
  const more = picked.length > shown && <ShowMore className="md:mt-3" onClick={() => setShown(shown + 20)} />;
  const list = (className: string) => (
    <ul data-rows className={className}>
      {picked.slice(0, shown).map((session) => (
        <li key={session.id}>
          <button type="button" onClick={() => onOpen(session)} className={`${ROW} grid w-full -outline-offset-2 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-0.5 px-2 py-2`}>
            <span className="text-[0.9375rem] font-medium"><span data-mask="text" title={longDay(session.practiced_on)}>{friendlyDay(session.practiced_on, today)}</span></span>
            <span className="font-heading text-right font-medium tabular-nums"><span data-mask="text">{formatDuration(session.duration_minutes)}</span></span>
            {session.notes && <span className="col-span-2 line-clamp-2 text-sm text-text-secondary"><span data-mask="text">{session.notes}</span></span>}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className="flex flex-col gap-3 md:hidden">
        <MonthCalendar sessions={own} today={today} selected={day} onSelect={(next) => setDay(next === day ? null : next)} />
        <div className="mt-1 flex min-h-11 items-center justify-between gap-3">
          <h2 className="text-lg font-medium">{day ? friendlyDay(day, today) : "History"}</h2>
          {day && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setDay(null)}>Show all</button>}
        </div>
        {picked.length === 0 ? <EmptyCard>No practice on this day.</EmptyCard> : list("card p-2")}
        {more}
      </div>
      <ScrollTile id="skill-history" title="History" className="max-md:hidden @min-[60rem]:col-span-4 @min-[60rem]:min-h-72 @min-[72rem]:col-start-9 @min-[72rem]:row-span-2 @min-[72rem]:row-start-1">
        {list("")}
        {more}
      </ScrollTile>
    </>
  );
}
