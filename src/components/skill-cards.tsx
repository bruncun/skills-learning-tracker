"use client";

import { ChevronRight, Flame, Plus, Timer } from "lucide-react";
import type { Skill } from "@/lib/data";
import { formatDuration } from "@/lib/duration";
import { plural } from "@/lib/format";
import { onPlainClick, skillUrl } from "@/lib/skill-url";
import { total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { CountUp } from "./motion";
import { type Goal, goalFor, GoalRing, Initial } from "./parts";
import type { ViewProps } from "./views";

type SkillProps = ViewProps & { skill: Skill };

function details({ skill, sessions, today }: SkillProps) {
  const own = sessions.filter((s) => s.skill_id === skill.id);
  return { own, streak: streakFor(own, today), goal: goalFor(skill, own, today) };
}

/** For a tile with the `tinted` class. */
export const tint = (color: string) => ({ "--tint": color }) as React.CSSProperties;

function Ring({ skill, goal, size }: { skill: Skill; goal: Goal | null; size: string }) {
  return goal ? (
    <GoalRing goal={goal} color={skill.color} label={goal.text} size={size} />
  ) : (
    <Initial skill={skill} className={`rounded-full ${size}`} />
  );
}

/** Desktop: a small card, so many skills stay easy to scan. Click it to see the skill's page. */
export function SkillCard(props: SkillProps) {
  const { skill } = props;
  const { own, streak, goal } = details(props);
  return (
    <li className="subtile relative lift flex snap-start items-center gap-3 py-2.5 pr-2 pl-3">
      <Ring skill={skill} goal={goal} size="size-11 text-xs" />
      <div className="min-w-0 flex-1">
        <h3 className="text-[0.9375rem] leading-tight font-semibold">
          <a href={skillUrl(skill.id)} onClick={onPlainClick(() => props.onOpenSkill(skill.id))} className="block truncate outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-accent">
            <span data-mask="text">{skill.name}</span>
          </a>
        </h3>
        <p className="mt-0.5 flex items-center gap-2 text-sm font-medium whitespace-nowrap">
          <span data-mask="text" className="font-heading tabular-nums"><CountUp value={total(own)} as="duration" /></span>
          {streak.current > 0 && (
            <span data-mask="text" className="flex items-center gap-0.5">
              {/* an empty flame is a streak still to keep today. "Practice next" says so in words */}
              <Flame className={`size-3.5 text-streak ${streak.status === "at-risk" ? "" : "fill-streak"}`} aria-hidden />
              {streak.current}<span className="sr-only">{`-day streak${streak.status === "at-risk" ? ", at risk" : ""}`}</span>
            </span>
          )}
        </p>
        <p className="text-xs text-text-secondary">
          {/* a total goal's progress is the time above */}
          <span className="block truncate"><span data-mask="text">{!goal ? "No goal set" : skill.goal_type === "weekly" ? goal.text : `Goal: ${skill.goal_hours}h`}</span></span>
        </p>
      </div>
      {/* with a mouse, the timer shows when it can be used */}
      <div className="relative flex shrink-0">
        <button type="button" aria-label={`Start a ${skill.name} timer`} className="btn btn-bare btn-sm btn-icon show-on-hover" onClick={() => props.onStartTimer(skill.id)}>
          <Timer className="size-4 shrink-0" />
        </button>
        <button type="button" aria-label={`Log ${skill.name}`} className="btn btn-bare btn-sm btn-icon" onClick={() => props.onLog(skill.id)}>
          <Plus className="size-4" />
        </button>
      </div>
    </li>
  );
}

/** Phone, Today: a small card in the tile of skills. Tap it to log; the arrow opens the skill's page. */
export function SkillTile(props: SkillProps) {
  const { skill } = props;
  const { own, streak, goal } = details(props);
  return (
    <li className="subtile relative lift flex snap-start">
      <button type="button" onClick={() => props.onLog(skill.id)} className="flex min-w-0 flex-1 flex-col gap-2 rounded-xl p-3 text-left -outline-offset-2 active:opacity-70">
        <span aria-hidden className="flex items-center gap-2">
          <Ring skill={skill} goal={goal} size="size-11 text-xs" />
          {streak.current > 0 && (
            <span data-mask="text" className="text-xs leading-tight">
              <span className="flex items-center gap-0.5 text-sm font-medium"><Flame className="size-3.5 fill-streak/30 text-streak" /> {streak.current}</span>
              {streak.status === "at-risk" && <span className="text-warning">at risk</span>}
            </span>
          )}
        </span>
        <span className="block w-full min-w-0">
          <span className="block truncate font-semibold"><span className="sr-only">Log </span><span data-mask="text">{skill.name}</span></span>
          <span className="block text-xs text-text-secondary"><span data-mask="text">{goal?.text ?? `${formatDuration(total(own))} in total`}</span></span>
          {streak.current > 0 && <span className="sr-only">{`${streak.current}-day streak${streak.status === "at-risk" ? ", at risk" : ""}`}</span>}
        </span>
      </button>
      <a href={skillUrl(skill.id)} onClick={onPlainClick(() => props.onOpenSkill(skill.id))} aria-label={`${skill.name} details`} className="btn btn-bare btn-icon absolute top-1 right-1">
        <ChevronRight className="size-5" />
      </a>
    </li>
  );
}

/** Phone, Skills: a row with more about each. Tap it to log; the arrow opens the skill's page. */
export function SkillRow(props: SkillProps) {
  const { skill } = props;
  const { own, streak, goal } = details(props);
  return (
    <li className="card lift flex items-center gap-3 pr-3">
      <button type="button" onClick={() => props.onLog(skill.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-3 text-left -outline-offset-2 active:opacity-70">
        <span aria-hidden><Ring skill={skill} goal={goal} size="size-14 text-xs" /></span>
        <span className="min-w-0">
          <span className="block truncate font-semibold"><span className="sr-only">Log </span><span data-mask="text">{skill.name}</span></span>
          <span className="block text-sm text-text-secondary"><span data-mask="text">{goal?.text ?? `${formatDuration(total(own))} in total`}</span></span>
          {streak.current > 0 && (
            <span data-mask="text" className="flex w-fit items-center gap-1 text-sm">
              <Flame className="size-3.5 fill-streak/30 text-streak" aria-hidden /> {plural(streak.current, "day")}
              {streak.status === "at-risk" && <span className="text-warning">· at risk</span>}
            </span>
          )}
        </span>
      </button>
      <a href={skillUrl(skill.id)} onClick={onPlainClick(() => props.onOpenSkill(skill.id))} aria-label={`${skill.name} details`} className="btn btn-bare btn-icon">
        <ChevronRight className="size-5" />
      </a>
    </li>
  );
}
