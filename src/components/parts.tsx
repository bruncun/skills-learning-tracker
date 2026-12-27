import { ChevronRight, Flame, Plus, Timer } from "lucide-react";
import type { Session, Skill } from "@/lib/data";
import { addDays } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { friendlyDay, plural, weekdayLetter } from "@/lib/format";
import { total } from "@/lib/stats";
import { skillUrl } from "@/lib/skill-url-script";
import { type Streak, streakFor } from "@/lib/streaks";
import { ProgressRing } from "./ui";

export function StreakCount({ streak, size = "text-6xl" }: { streak: Streak; size?: string }) {
  return (
    <p className="flex items-center gap-3">
      <span data-mask="shape" className="rounded-full">
      <Flame
        className={`size-12 ${streak.status === "broken" ? "text-text-tertiary" : "fill-streak/30 text-streak"} ${streak.status === "at-risk" ? "opacity-60" : ""}`}
        aria-hidden
      />
      </span>
      <span data-mask="text" className={`font-heading font-bold tabular-nums ${size}`}>{streak.current}</span>
      <span data-mask="text" className="self-end pb-1 text-text-secondary">{streak.current === 1 ? "day" : "days"}</span>
    </p>
  );
}

export function WeekDots({ days, weekStart, today }: { days: string[]; weekStart: string; today: string }) {
  return (
    <ol aria-label="This week" className="grid w-full grid-cols-7 gap-1.5 text-center text-xs text-text-secondary">
      {Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((day) => {
        const done = days.includes(day);
        return (
          <li key={day} className="flex flex-col items-center gap-1">
            <span aria-hidden>{weekdayLetter(day)}</span>
            <span
              data-mask="shape"
              className={`flex aspect-square w-full max-w-9 items-center justify-center rounded-full border ${
                done ? "border-streak bg-streak text-bg-primary" : day === today ? "border-dashed border-streak" : "border-border"
              }`}
            >
              {done && <Flame className="size-3.5 fill-current" aria-hidden />}
              <span className="sr-only">{`${friendlyDay(day, today)}: ${done ? "practiced" : "no practice"}`}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export type Goal = { done: number; ratio: number; text: string };

export function goalFor(skill: Skill, own: Session[], weekStart: string): Goal | null {
  if (!skill.goal_hours) return null;
  const weekly = skill.goal_type === "weekly";
  const done = total(weekly ? own.filter((s) => s.practiced_on >= weekStart) : own);
  return {
    done,
    ratio: done / (skill.goal_hours * 60),
    text: `${formatDuration(done)} of ${skill.goal_hours}h ${weekly ? "this week" : "in total"}`,
  };
}

type SkillProps = {
  skill: Skill;
  sessions: Session[];
  weekStart: string;
  today: string;
  onOpen: () => void;
  onTimer: () => void;
  onLog: () => void;
};

function details({ skill, sessions, weekStart, today }: SkillProps) {
  const own = sessions.filter((s) => s.skill_id === skill.id);
  return {
    own,
    streak: streakFor(own.map((s) => s.practiced_on), today),
    goal: goalFor(skill, own, weekStart),
  };
}

export const tint = (color: string) => ({ backgroundImage: `linear-gradient(145deg, color-mix(in srgb, ${color} 14%, transparent), transparent 55%)` });

/** A real link, so it can open in a new tab; a plain click switches without loading anything. */
function openLink(skill: Skill, onOpen: () => void) {
  return {
    href: skillUrl(skill.id),
    onClick: (event: React.MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      onOpen();
    },
  };
}

/** Desktop: a roomy card. Click it to see the skill's page. */
export function SkillCard(props: SkillProps) {
  const { skill, onOpen, onTimer, onLog } = props;
  const { own, streak, goal } = details(props);
  return (
    <li className="card relative flex flex-col gap-4 p-5 transition-transform hover:-translate-y-0.5" style={tint(skill.color)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <span aria-hidden data-mask="shape" className="size-3 shrink-0 rounded-full" style={{ background: skill.color }} />
            <a {...openLink(skill, onOpen)} className="min-w-0 truncate outline-none after:absolute after:inset-0 after:rounded-[1.1875rem] focus-visible:after:outline-2 focus-visible:after:outline-accent">
              <span data-mask="text">{skill.name}</span>
            </a>
          </h3>
          <p className="font-heading mt-2 text-3xl font-bold tabular-nums"><span data-mask="text">{formatDuration(total(own))}</span></p>
          <p className="text-sm text-text-secondary"><span data-mask="text">{plural(own.length, "session")}</span></p>
        </div>
        {goal && (
          <ProgressRing value={goal.ratio} color={skill.color} label={`${Math.round(goal.ratio * 100)}% of goal`}>
            <span data-mask="text">{Math.round(goal.ratio * 100)}%</span>
          </ProgressRing>
        )}
      </div>
      <p className="text-sm text-text-secondary"><span data-mask="text">{goal?.text ?? "No goal set"}</span></p>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
        <p data-mask="text" className="flex items-center gap-1.5 text-sm font-medium">
          <Flame className={`size-4 ${streak.current ? "fill-streak/30 text-streak" : "text-text-tertiary"}`} aria-hidden />
          {streak.current ? `${streak.current}-day streak` : "No streak yet"}
          {streak.status === "at-risk" && <span className="text-warning">at risk</span>}
        </p>
        <div className="relative flex gap-3">
          <button type="button" aria-label={`Start a ${skill.name} timer`} className="btn w-11 px-0 text-text-secondary hover:bg-bg-tertiary" onClick={onTimer}>
            <Timer className="size-5" />
          </button>
          <button type="button" aria-label={`Log ${skill.name}`} className="btn btn-quiet w-11 px-0" onClick={onLog}>
            <Plus className="size-5" />
          </button>
        </div>
      </div>
    </li>
  );
}

/** Phone: a row. Tap it to log; the arrow opens the skill's page. */
export function SkillRow(props: SkillProps) {
  const { skill, onOpen, onLog } = props;
  const { own, streak, goal } = details(props);
  return (
    <li className="card flex items-center gap-3 pr-3" style={tint(skill.color)}>
      <button type="button" onClick={onLog} aria-label={`Log ${skill.name}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-[1.1875rem] p-3 text-left -outline-offset-2 active:opacity-70">
        <span className="scale-90">
          <ProgressRing value={goal?.ratio ?? 0} color={skill.color} label={goal ? goal.text : "No goal set"}>
            {goal ? <span data-mask="text">{Math.round(goal.ratio * 100)}%</span> : <Plus className="size-5" aria-hidden />}
          </ProgressRing>
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold"><span data-mask="text">{skill.name}</span></span>
          <span className="block text-sm text-text-secondary"><span data-mask="text">{goal?.text ?? `${formatDuration(total(own))} in total`}</span></span>
          {streak.current > 0 && (
            <span data-mask="text" className="flex w-fit items-center gap-1 text-sm">
              <Flame className="size-3.5 fill-streak/30 text-streak" aria-hidden /> {plural(streak.current, "day")}
              {streak.status === "at-risk" && <span className="text-warning">· at risk</span>}
            </span>
          )}
        </span>
      </button>
      <a {...openLink(skill, onOpen)} aria-label={`${skill.name} details`} className="btn w-11 px-0 text-text-secondary">
        <ChevronRight className="size-5" />
      </a>
    </li>
  );
}

export function SessionList({
  sessions,
  skills,
  today,
  onOpen,
}: {
  sessions: Session[];
  skills: Skill[];
  today: string;
  onOpen: (session: Session) => void;
}) {
  return (
    <ul className="card divide-y divide-border-subtle overflow-hidden">
      {sessions.map((session) => {
        const skill = skills.find((s) => s.id === session.skill_id);
        return (
          <li key={session.id}>
            <button type="button" onClick={() => onOpen(session)} className="flex min-h-19 w-full items-center gap-3 p-3.5 text-left -outline-offset-2 hover:bg-bg-tertiary/50 [li:first-child_&]:rounded-t-[1.1875rem] [li:last-child_&]:rounded-b-[1.1875rem]">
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
