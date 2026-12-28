import { Flame } from "lucide-react";
import type { Session, Skill } from "@/lib/data";
import { addDays, mondayOf } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { friendlyDay, weekdayLetter } from "@/lib/format";
import { thisWeek, total } from "@/lib/stats";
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
    {skill?.name.charAt(0)}
  </span>
);

export const EmptyCard = ({ children }: { children: string }) => <p className="card p-6 text-center text-text-secondary">{children}</p>;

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

export function ProgressRing({ value, color, label, size = "size-20 text-sm", children }: { value: number; color: string; label: string; size?: string; children: React.ReactNode }) {
  const percent = Math.min(100, Math.max(0, value * 100));
  return (
    <div role="img" aria-label={label} className={`relative shrink-0 ${size}`}>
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
          strokeOpacity={percent > 0 ? 1 : 0}
          pathLength="100"
          strokeDasharray={`${percent} 100`}
          className="ring-value"
        />
      </svg>
      <div className="font-heading absolute inset-0 flex items-center justify-center font-semibold">{children}</div>
    </div>
  );
}

/** For greetings. Masked while the name isn't known. */
export const FirstName = ({ name }: { name: string }) => <span data-mask={name ? undefined : "text"}>{name.split(" ")[0] || "there"}</span>;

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

export function WeekDots({ sessions, today }: { sessions: Session[]; today: string }) {
  return (
    <ol aria-label="This week" className="grid w-full grid-cols-7 gap-1.5 text-center text-xs text-text-secondary">
      {Array.from({ length: 7 }, (_, i) => addDays(mondayOf(today), i)).map((day) => {
        const done = sessions.some((s) => s.practiced_on === day);
        return (
          <li key={day} className="flex flex-col items-center gap-1">
            <span aria-hidden>{weekdayLetter(day)}</span>
            <span
              data-mask="shape"
              className={`flex aspect-square w-full max-w-9 items-center justify-center rounded-full border motion-safe:transition-colors motion-safe:duration-300 ${
                done ? "border-streak bg-streak text-bg-primary" : day === today ? "border-dashed border-streak" : "border-transparent bg-text-primary/6 in-data-[contrast=more]:border-border"
              }`}
            >
              <Flame className={`light-up size-3.5 fill-current ${done ? "" : "scale-0"}`} aria-hidden />
              <span className="sr-only">{`${friendlyDay(day, today)}: ${done ? "practiced" : "no practice"}`}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** A skill's last seven days, today at the end. The days are in its color, so they stand out on a calm tile. */
export function LastDays({ skill, sessions, today, className }: { skill: Skill; sessions: Session[]; today: string; className: string }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => ({ day, done: sessions.some((s) => s.skill_id === skill.id && s.practiced_on === day) }));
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

export function GoalRing({ goal, color, label, size }: { goal: Goal; color: string; label?: string; size?: string }) {
  const percent = Math.round(goal.ratio * 100);
  return (
    <ProgressRing value={goal.ratio} color={color} label={label ?? `${percent}% of goal`} size={size}>
      <span data-mask="text" className="tabular-nums"><CountUp value={percent} as="percent" /></span>
    </ProgressRing>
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
