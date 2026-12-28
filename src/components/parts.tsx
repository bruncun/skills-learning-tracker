import { Flame } from "lucide-react";
import type { Session, Skill } from "@/lib/data";
import { addDays, daysFrom } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { firstLetter, firstName, friendlyDay, weekdayLetter } from "@/lib/format";
import { ofSkill, onDay, thisWeek, total } from "@/lib/stats";
import type { Streak } from "@/lib/streaks";
import { Burst, CountUp } from "./motion";

// Nothing here needs the browser, so server and client components can both use it.

/** Every page's main part. The skip link lands here, clear of the bar that stays at the top. */
export function Main({ className, children }: { className: string; children: React.ReactNode }) {
  // eslint-disable-next-line no-restricted-syntax -- the one place for it
  return <main id="main" tabIndex={-1} className={`outline-none ${className}`}>{children}</main>;
}

/** A skill's color, next to its name. */
export function Dot({ color, className = "size-3" }: { color: string; className?: string }) {
  return <span aria-hidden data-mask="shape" className={`shrink-0 rounded-full forced-color-adjust-none ${className}`} style={{ background: color }} />;
}

/** A skill's color, for the `tinted` and `initial` classes. */
export const tint = (color?: string) => ({ "--tint": color }) as React.CSSProperties;

/** A skill's first letter on its color. */
export const Initial = ({ skill, className }: { skill?: Skill; className: string }) => (
  <span
    aria-hidden
    data-mask="shape"
    className={`font-heading initial flex shrink-0 items-center justify-center rounded-full font-semibold uppercase ${className}`}
    style={tint(skill?.color)}
  >
    {firstLetter(skill?.name ?? "")}
  </span>
);

export const EmptyCard = ({ children }: { children: string }) => <p className="card p-6 text-center text-text-secondary">{children}</p>;

/** A whole page with one thing to say. */
export function Message({ title, action, role, children }: { title: string; action: React.ReactNode; role?: "alert"; children: React.ReactNode }) {
  return (
    <Main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <div role={role}>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 max-w-sm text-text-secondary">{children}</p>
      </div>
      {action}
    </Main>
  );
}

export function Logo() {
  return (
    <span className="font-heading inline-flex items-center gap-2.5 text-lg font-semibold">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill="var(--color-accent)" />
        <path d="M16 8a8 8 0 1 1-7.6 10.5" fill="none" stroke="var(--color-bg-primary)" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      SkillTrack
    </span>
  );
}

/** For greetings. Masked while the name isn't known. */
export const FirstName = ({ name }: { name: string }) => <span data-mask={name ? undefined : "text"}>{firstName(name) || "there"}</span>;

export function StreakCount({ streak, size = "text-6xl" }: { streak: Streak; size?: string }) {
  return (
    <p className="flex items-center gap-2">
      <span className="relative text-streak">
        <Flame
          className={`flare size-11 ${streak.status === "broken" ? "text-text-tertiary" : "fill-streak text-streak"} ${streak.status === "at-risk" ? "opacity-60" : ""}`}
          aria-hidden
        />
        <Burst level={streak.current} />
      </span>
      <span data-mask="text" className={`font-heading font-bold tabular-nums ${size}`}><CountUp value={streak.current} /></span>
      <span data-mask="text" className="self-end pb-1 text-text-secondary">{streak.current === 1 ? "day" : "days"}</span>
    </p>
  );
}

/** A skill's last seven days, today at the end. The days are in its color, so they stand out on a calm tile. */
export function LastDays({ skill, sessions, today, className }: { skill: Skill; sessions: Session[]; today: string; className: string }) {
  const own = ofSkill(sessions, skill.id);
  const days = daysFrom(addDays(today, -6), 7).map((day) => ({ day, done: onDay(own, day).length > 0 }));
  return (
    <div role="img" aria-label={`Practiced on ${days.filter(({ done }) => done).length} of the last 7 days`} className={`flex gap-1.5 ${className}`}>
      {days.map(({ day, done }) => (
        <span
          key={day}
          data-mask="shape"
          className={`flex size-7 items-center justify-center rounded-full text-xs font-medium forced-color-adjust-none ${done ? "text-white" : day === today ? "border-2 border-dashed" : "bg-text-primary/6"}`}
          style={done ? { background: `color-mix(in srgb, ${skill.color} 88%, black)` } : { borderColor: skill.color }}
        >
          {weekdayLetter(day)}
        </span>
      ))}
    </div>
  );
}

/** "8 days", counting when it changes. */
export const DayCount = ({ days }: { days: number }) => <><CountUp value={days} /> {days === 1 ? "day" : "days"}</>;

export type Goal = { done: number; ratio: number; text: string };

export function goalFor(skill: Skill, own: Session[], today: string): Goal | null {
  if (!skill.goal_hours) return null;
  const weekly = skill.goal_type === "weekly";
  const done = total(weekly ? thisWeek(own, today) : own);
  return {
    done,
    ratio: done / (skill.goal_hours * 60),
    text: `${formatDuration(done)} of ${skill.goal_hours}h ${weekly ? "this week" : "in total"}`,
  };
}

export function GoalRing({ goal, color, label, size = "size-20 text-sm" }: { goal: Goal; color: string; label?: string; size?: string }) {
  const percent = Math.round(goal.ratio * 100);
  const filled = Math.min(100, goal.ratio * 100);
  return (
    <div role="img" aria-label={label ?? `${percent}% of goal`} className={`relative shrink-0 ${size}`}>
      <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="4" stroke={color} opacity="0.18" />
        {/* always here, so a first session fills it from empty */}
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          stroke={color}
          strokeOpacity={filled > 0 ? 1 : 0}
          pathLength="100"
          strokeDasharray={`${filled} 100`}
          className="ring-value"
        />
      </svg>
      <div className="font-heading absolute inset-0 flex items-center justify-center font-semibold">
        <span data-mask="text" className="tabular-nums"><CountUp value={percent} as="percent" /></span>
      </div>
    </div>
  );
}

export function Stat({ term, note, children }: { term: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-text-secondary">{term}{note}</dt>
      <dd className="font-heading text-lg font-semibold whitespace-nowrap tabular-nums"><span data-mask="text">{children}</span></dd>
    </div>
  );
}

/** A row of a tile's list, the same for skills and sessions. It has the tile's color until it is pointed at. */
export const ROW = "rounded-lg text-left hover:bg-rest active:bg-pointed motion-safe:transition-colors";

export function SessionList({
  sessions,
  skills,
  today,
  onOpen,
  className = "card p-1.5",
}: {
  sessions: Session[];
  skills: Skill[];
  today: string;
  onOpen?: (session: Session) => void;
  className?: string;
}) {
  return (
    <ul data-rows className={className}>
      {sessions.map((session) => {
        const skill = skills.find((s) => s.id === session.skill_id);
        return (
          <li key={session.id}>
            <button type="button" onClick={onOpen && (() => onOpen(session))} className={`${ROW} flex min-h-14 w-full -outline-offset-2 items-center gap-3 px-2 py-2`}>
              <Initial skill={skill} className="perk size-10" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9375rem] font-medium"><span data-mask="text">{skill?.name}</span></span>
                {session.notes && <span className="block truncate text-sm text-text-secondary"><span data-mask="text">{session.notes}</span></span>}
              </span>
              <span className="shrink-0 text-right">
                <span className="font-heading block font-medium tabular-nums"><span data-mask="text">{formatDuration(session.duration_minutes)}</span></span>
                <span className="block text-xs text-text-secondary"><span data-mask="text">{friendlyDay(session.practiced_on, today)}</span></span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * A list that can get long, in a tile that doesn't. Next to other tiles it takes the height of its
 * row; on its own it stops growing after a few rows. Either way the rest scrolls inside.
 */
export function ScrollTile({ id, title, className = "", children }: { id: string; title: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className={`card relative overflow-hidden ${className}`}>
      <div className="flex max-h-[28rem] flex-col @min-[60rem]:absolute @min-[60rem]:inset-0 @min-[60rem]:max-h-none">
        <h2 id={id} className="px-6 pt-3.5 pb-1 text-lg font-medium">{title}</h2>
        <div className="mr-2 ml-4 flex min-h-0 flex-1 flex-col overflow-y-auto mask-b-from-[calc(100%-1.5rem)] pr-2 pb-5">{children}</div>
      </div>
    </section>
  );
}
