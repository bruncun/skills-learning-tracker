import { Flame } from "lucide-react";
import type { Session, Skill } from "@/lib/data";
import { addDays, mondayOf } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { friendlyDay, weekdayLetter } from "@/lib/format";
import { thisWeek, total } from "@/lib/stats";
import type { Streak } from "@/lib/streaks";
import { isMilestone } from "@/lib/cheer";
import { Burst, CountUp } from "./motion";

// Nothing here needs the browser, so server and client components can both use it.

/** Every page's main part. The skip link lands here, clear of the bar that stays at the top. */
export function Main({ className, children }: { className: string; children: React.ReactNode }) {
  return <main id="main" tabIndex={-1} className={`outline-none ${className}`}>{children}</main>;
}

/** A skill's color, next to its name. */
export function Dot({ color, className = "size-3" }: { color: string; className?: string }) {
  return <span aria-hidden data-mask="shape" className={`shrink-0 rounded-full forced-color-adjust-none ${className}`} style={{ background: color }} />;
}

export const EmptyCard = ({ children }: { children: string }) => <p className="card p-6 text-center text-text-secondary">{children}</p>;

export function Logo() {
  return (
    <span className="font-heading inline-flex items-center gap-2.5 text-lg font-bold">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill="var(--color-accent)" />
        <path d="M16 8a8 8 0 1 1-7.6 10.5" fill="none" stroke="var(--color-bg-primary)" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      SkillTrack
    </span>
  );
}

export function ProgressRing({ value, color, label, children }: { value: number; color: string; label: string; children: React.ReactNode }) {
  const percent = Math.min(100, Math.max(0, value * 100));
  return (
    <div role="img" aria-label={label} className="relative size-20 shrink-0">
      <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" stroke={color} opacity="0.18" />
        {/* always here, so a first session fills it from empty */}
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          stroke={color}
          strokeOpacity={percent > 0 ? 1 : 0}
          pathLength="100"
          strokeDasharray={`${percent} 100`}
          className="ring-value"
        />
      </svg>
      <div className="font-heading absolute inset-0 flex items-center justify-center text-sm font-bold">{children}</div>
    </div>
  );
}

/** For greetings. Masked while the name isn't known. */
export const FirstName = ({ name }: { name: string }) => <span data-mask={name ? undefined : "text"}>{name.split(" ")[0] || "there"}</span>;

export function StreakCount({ streak, size = "text-6xl" }: { streak: Streak; size?: string }) {
  return (
    <p className="flex items-center gap-3">
      <span className="relative text-streak">
        <Flame
          className={`flare size-12 ${streak.status === "broken" ? "text-text-tertiary" : "fill-streak/30 text-streak"} ${streak.status === "at-risk" ? "opacity-60" : ""}`}
          aria-hidden
        />
        <Burst level={streak.current} big={isMilestone(streak.current)} />
      </span>
      <span data-mask="text" className={`bump font-heading font-bold tabular-nums ${size}`}><CountUp value={streak.current} /></span>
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
                done ? "border-streak bg-streak text-bg-primary" : day === today ? "border-dashed border-streak" : "border-border"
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

export function GoalRing({ goal, color, label }: { goal: Goal; color: string; label?: string }) {
  const percent = Math.round(goal.ratio * 100);
  return (
    <ProgressRing value={goal.ratio} color={color} label={label ?? `${percent}% of goal`}>
      <span data-mask="text" className="tabular-nums"><CountUp value={percent} as="percent" /></span>
      <span className="absolute inset-0" style={{ color }}><Burst level={goal.ratio >= 1 ? 1 : 0} /></span>
    </ProgressRing>
  );
}

export function Stat({ term, note, children }: { term: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-text-secondary">{term}{note}</dt>
      <dd className="font-heading text-xl font-bold whitespace-nowrap tabular-nums @max-[17rem]:text-lg"><span data-mask="text">{children}</span></dd>
    </div>
  );
}

/** A button that fills a row of a card's list, and follows the card's corners. */
export const ROW = "w-full rounded-none text-left -outline-offset-2 hover:bg-bg-tertiary/50 [li:first-child_&]:rounded-t-[1.1875rem] [li:last-child_&]:rounded-b-[1.1875rem]";

export function SessionList({
  sessions,
  skills,
  today,
  onOpen,
}: {
  sessions: Session[];
  skills: Skill[];
  today: string;
  onOpen?: (session: Session) => void;
}) {
  return (
    <ul data-rows className="card divide-y divide-border-subtle overflow-hidden">
      {sessions.map((session) => {
        const skill = skills.find((s) => s.id === session.skill_id);
        return (
          <li key={session.id}>
            <button type="button" onClick={onOpen && (() => onOpen(session))} className={`${ROW} flex min-h-19 items-center gap-3 p-3.5`}>
              <span
                aria-hidden
                data-mask="shape"
                className="font-heading flex size-10 shrink-0 items-center justify-center rounded-xl font-bold uppercase"
                style={{ background: `color-mix(in srgb, ${skill?.color} 20%, transparent)` }}
              >
                {skill?.name.charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold"><span data-mask="text">{skill?.name}</span></span>
                {session.notes && <span className="block truncate text-sm text-text-secondary"><span data-mask="text">{session.notes}</span></span>}
              </span>
              <span className="shrink-0 text-right">
                <span className="font-heading block font-bold tabular-nums"><span data-mask="text">{formatDuration(session.duration_minutes)}</span></span>
                <span className="block text-sm text-text-secondary"><span data-mask="text">{friendlyDay(session.practiced_on, today)}</span></span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
