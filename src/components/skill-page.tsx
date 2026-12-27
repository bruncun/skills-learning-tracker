"use client";

import { ArrowLeft, Check, Flame, Pencil, Plus, Timer as TimerIcon } from "lucide-react";
import { useState } from "react";
import type { Session, Skill } from "@/lib/data";
import { formatDuration } from "@/lib/duration";
import { friendlyDay, longDay, plural } from "@/lib/format";
import { byMonth, byWeek, paceFor } from "@/lib/progress";
import { total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { AccountMenu } from "./account-menu";
import { Heatmap } from "./heatmap";
import { MonthCalendar } from "./month-calendar";
import { goalFor, tint } from "./parts";
import { TimerBar } from "./timer";
import { TopBar } from "./top-bar";
import { TrendChart } from "./trend-chart";
import { ProgressRing } from "./ui";
import type { ViewProps } from "./views";

/** Everything about one skill. The same page on phones and desktop, with a layout for each. */
export function SkillPage({ skill, ...props }: ViewProps & { skill: Skill }) {
  const { today, weekStart, timer } = props;
  const own = props.sessions.filter((s) => s.skill_id === skill.id);
  const log = () => props.onLog(skill.id);
  const start = () => props.onStartTimer(skill.id);
  const timing = timer?.skill.id === skill.id;
  const back = (event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    props.onOpenSkill(null);
  };
  const timerLabel = timing ? "Open timer" : "Start timer";

  return (
    <div>
      <div className="hidden md:block">
        <TopBar {...props} onStart={start} onLog={log} />
      </div>
      <main className={`mx-auto flex w-full max-w-content flex-col gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] md:gap-5 md:px-8 md:py-8 ${timer ? "pb-44" : "pb-28"}`}>
        <div className="flex items-center justify-between md:hidden">
          <a href="?" onClick={back} aria-label="Back to dashboard" className="btn -ml-2 w-11 px-0"><ArrowLeft className="size-5" /></a>
          <AccountMenu name={props.name} guest={props.guest} onSignOut={props.onSignOut} />
        </div>

        <div>
          <a href="?" onClick={back} className="mb-1 -ml-1 hidden min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-text-secondary hover:text-text-primary md:inline-flex">
            <ArrowLeft className="size-4" aria-hidden /> Dashboard
          </a>
          <div className="flex items-center justify-between gap-4">
            <h1 className="flex min-w-0 items-center gap-3 text-2xl font-bold">
              <span aria-hidden data-mask="shape" className="size-4 shrink-0 rounded-full" style={{ background: skill.color }} />
              <span data-mask="text" className="min-w-0 break-words">{skill.name}</span>
            </h1>
            <div className="flex shrink-0 gap-3">
              <button type="button" className="btn btn-quiet hidden md:inline-flex" onClick={start}>
                <TimerIcon className="size-4" aria-hidden /> {timerLabel}
              </button>
              <button type="button" aria-label={`Edit ${skill.name}`} className="btn btn-quiet w-11 px-0" onClick={() => props.onEditSkill(skill)}>
                <Pencil className="size-4" />
              </button>
            </div>
          </div>
        </div>

        <Stats skill={skill} own={own} today={today} />

        {own.length === 0 ? (
          <section className="card flex flex-col items-center gap-4 px-6 py-12 text-center">
            <p className="font-heading text-lg font-bold">No sessions logged yet</p>
            <p className="max-w-sm text-text-secondary">Start the timer and practice, or log something you&apos;ve already done. Your trend, calendar and history will build up here.</p>
            <div className="hidden gap-3 md:flex">
              <button type="button" className="btn btn-quiet" onClick={start}><TimerIcon className="size-4" aria-hidden /> {timerLabel}</button>
              <button type="button" className="btn btn-primary" onClick={log}><Plus className="size-4" strokeWidth={3} aria-hidden /> Log session</button>
            </div>
          </section>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <Trend skill={skill} own={own} today={today} />
              <Goal skill={skill} own={own} today={today} weekStart={weekStart} onEdit={() => props.onEditSkill(skill)} />
            </div>
            <section aria-label="Practice calendar" className="card hidden px-6 py-5 md:block">
              <Heatmap skills={[skill]} sessions={own} today={today} filterable={false} />
            </section>
            <History own={own} today={today} onOpen={props.onOpenSession} />
          </>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        {timer && <TimerBar {...timer} className="absolute inset-x-4 -top-14" />}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="btn btn-quiet min-h-12" onClick={start}><TimerIcon className="size-4" aria-hidden /> {timerLabel}</button>
          <button type="button" className="btn btn-primary min-h-12" onClick={log}><Plus className="size-4" strokeWidth={3} aria-hidden /> Log session</button>
        </div>
      </div>
    </div>
  );
}

function Stats({ skill, own, today }: { skill: Skill; own: Session[]; today: string }) {
  const streak = streakFor(own.map((s) => s.practiced_on), today);
  const stats: [string, React.ReactNode][] = [
    ["Current streak", <span key="streak" className="inline-flex items-center gap-1.5">
      <Flame className={`size-5 ${streak.status === "broken" ? "text-text-tertiary" : "fill-streak/30 text-streak"}`} aria-hidden />
      {plural(streak.current, "day")}
    </span>],
    ["Best streak", plural(streak.longest, "day")],
    ["Sessions", String(own.length)],
    ["Average session", own.length ? formatDuration(Math.round(total(own) / own.length)) : "–"],
  ];
  return (
    <section aria-label="Totals" className="card grid grid-cols-1 items-center gap-x-10 gap-y-5 p-5 md:px-6 lg:grid-cols-[14rem_minmax(0,1fr)]" style={tint(skill.color)}>
      <div>
        <p className="text-sm font-semibold text-text-secondary">Total practice</p>
        <p className="font-heading text-5xl font-bold tabular-nums"><span data-mask="text" className="inline-block">{formatDuration(total(own))}</span></p>
      </div>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map(([term, value]) => (
          <div key={term}>
            <dt className="text-xs text-text-secondary">
              {term}
              {term === "Current streak" && streak.status === "at-risk" && <span className="font-semibold text-warning"> · at risk</span>}
            </dt>
            <dd className="font-heading text-xl font-bold whitespace-nowrap tabular-nums"><span data-mask="text">{value}</span></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Trend({ skill, own, today }: { skill: Skill; own: Session[]; today: string }) {
  const [unit, setUnit] = useState<"week" | "month">("week");
  const buckets = unit === "week" ? byWeek(own, today) : byMonth(own, today);
  // the current one isn't over, so it would drag the average down
  const past = buckets.slice(0, -1);
  const started = past.findIndex((b) => b.minutes > 0);
  const average = started < 0 ? 0 : Math.round(past.slice(started).reduce((sum, b) => sum + b.minutes, 0) / (past.length - started));
  const goal = unit === "week" && skill.goal_type === "weekly" && skill.goal_hours ? skill.goal_hours * 60 : undefined;

  return (
    <section aria-labelledby="trend-title" className="card p-5 md:px-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 id="trend-title" className="text-lg font-bold">Trend</h2>
          <p className="text-sm text-text-secondary">
            <span data-mask="text">{average ? `${formatDuration(average)} a ${unit} on average` : `Your first ${unit}s will show here`}</span>
          </p>
        </div>
        <fieldset className="flex shrink-0 rounded-xl bg-bg-tertiary p-1">
          <legend className="sr-only">Show practice by</legend>
          {(["week", "month"] as const).map((value) => (
            <label key={value} className="flex min-h-9 cursor-pointer items-center rounded-lg px-3 text-sm font-medium text-text-secondary has-checked:bg-raised has-checked:text-text-primary has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-accent">
              <input type="radio" name="trend" className="sr-only" checked={unit === value} onChange={() => setUnit(value)} />
              {value === "week" ? "Weeks" : "Months"}
            </label>
          ))}
        </fieldset>
      </div>
      <TrendChart key={unit} buckets={buckets} unit={unit} color={skill.color} goal={goal} />
    </section>
  );
}

function Goal({ skill, own, today, weekStart, onEdit }: { skill: Skill; own: Session[]; today: string; weekStart: string; onEdit: () => void }) {
  const goal = goalFor(skill, own, weekStart);
  const pace = paceFor(skill, own, today);
  return (
    <section aria-labelledby="goal-title" className="card flex flex-col gap-4 p-5 md:px-6">
      <h2 id="goal-title" className="text-lg font-bold">{skill.goal_type === "weekly" ? "Weekly goal" : "Goal"}</h2>
      {goal && pace ? (
        <div className="my-auto flex items-center gap-5 lg:flex-col lg:text-center">
          <div className="lg:my-2 lg:scale-125">
            <ProgressRing value={goal.ratio} color={skill.color} label={`${Math.round(goal.ratio * 100)}% of goal`}>
              <span data-mask="text">{Math.round(goal.ratio * 100)}%</span>
            </ProgressRing>
          </div>
          <div className="min-w-0">
            <p className="font-semibold"><span data-mask="text">{goal.text}</span></p>
            <p className={`flex items-center gap-1 text-sm font-semibold lg:justify-center ${pace.status === "reached" || pace.status === "on-pace" ? "text-accent" : pace.status === "behind" ? "text-warning" : "text-text-secondary"}`}>
              <span data-mask="text" className="inline-flex items-center gap-1">
                {pace.status === "reached" && <Check className="size-4" strokeWidth={3} aria-hidden />}
                {pace.label}
              </span>
            </p>
            <p className="mt-1 text-sm text-text-secondary"><span data-mask="text">{pace.text}</span></p>
          </div>
        </div>
      ) : (
        <div className="my-auto flex flex-col items-start gap-3 lg:items-center lg:text-center">
          <p className="text-sm text-text-secondary">Aim for a few hours a week, or a big total to grow into.</p>
          <button type="button" className="btn btn-quiet" onClick={onEdit}>Set a goal</button>
        </div>
      )}
    </section>
  );
}

function History({ own, today, onOpen }: { own: Session[]; today: string; onOpen: (session: Session) => void }) {
  const [shown, setShown] = useState(10);
  const [day, setDay] = useState<string | null>(null);
  const picked = day ? own.filter((s) => s.practiced_on === day) : own;

  return (
    <>
      <div className="md:hidden">
        <MonthCalendar sessions={own} today={today} selected={day} onSelect={(next) => setDay(next === day ? null : next)} />
      </div>
      <section aria-labelledby="skill-history" className="mt-2 flex flex-col gap-3">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h2 id="skill-history" className="text-xl font-bold">{day ? friendlyDay(day, today) : "History"}</h2>
          {day && <button type="button" className="btn btn-quiet text-sm" onClick={() => setDay(null)}>Show all</button>}
        </div>
        {picked.length === 0 ? (
          <p className="card p-6 text-center text-text-secondary">No practice on this day.</p>
        ) : (
          <ul className="card divide-y divide-border-subtle overflow-hidden">
            {picked.slice(0, shown).map((session) => (
              <li key={session.id}>
                <button
                  type="button"
                  onClick={() => onOpen(session)}
                  className="grid min-h-15 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-0.5 rounded-none px-5 py-3.5 text-left -outline-offset-2 hover:bg-bg-tertiary/50 md:grid-cols-[10rem_minmax(0,1fr)_auto] md:px-6 [li:first-child_&]:rounded-t-[1.1875rem] [li:last-child_&]:rounded-b-[1.1875rem]"
                >
                  <span className="font-semibold"><span data-mask="text" title={longDay(session.practiced_on)}>{friendlyDay(session.practiced_on, today)}</span></span>
                  <span className="font-heading text-right font-bold tabular-nums md:order-last"><span data-mask="text">{formatDuration(session.duration_minutes)}</span></span>
                  {session.notes ? (
                    <span className="col-span-2 line-clamp-2 text-sm text-text-secondary md:col-span-1"><span data-mask="text">{session.notes}</span></span>
                  ) : (
                    <span className="hidden md:block" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
        {picked.length > shown && (
          <button type="button" className="btn btn-quiet self-center" onClick={() => setShown(shown + 20)}>Show more</button>
        )}
      </section>
    </>
  );
}
