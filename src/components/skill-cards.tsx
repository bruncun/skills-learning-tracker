"use client";

import { ChevronRight, Flame, Plus, Target, Timer } from "lucide-react";
import type { Skill } from "@/lib/data";
import { formatDuration } from "@/lib/duration";
import { plural } from "@/lib/format";
import { onPlainClick, skillUrl } from "@/lib/skill-url";
import { total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { CountUp } from "./motion";
import { Dot, type Goal, goalFor, GoalRing, ProgressRing } from "./parts";
import type { ViewProps } from "./views";

type SkillProps = ViewProps & { skill: Skill };

function details({ skill, sessions, today }: SkillProps) {
  const own = sessions.filter((s) => s.skill_id === skill.id);
  return { own, streak: streakFor(own, today), goal: goalFor(skill, own, today) };
}

export const tint = (color: string) => ({ backgroundImage: `linear-gradient(145deg, color-mix(in srgb, ${color} 14%, transparent), transparent 55%)` });

function Ring({ skill, goal, size }: { skill: Skill; goal: Goal | null; size: string }) {
  return goal ? (
    <GoalRing goal={goal} color={skill.color} label={goal.text} size={size} />
  ) : (
    <ProgressRing value={0} color={skill.color} label="No goal set" size={size}><Target className="size-4 text-text-secondary" aria-hidden /></ProgressRing>
  );
}

/** Desktop: a small card, so ten or more skills stay easy to scan. Click it to see the skill's page. */
export function SkillCard(props: SkillProps) {
  const { skill } = props;
  const { own, streak, goal } = details(props);
  return (
    <li className="card relative flex flex-col gap-1.5 p-2.5 pl-4 lift" style={tint(skill.color)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex min-w-0 items-center gap-2 font-bold">
          <Dot color={skill.color} className="size-2.5" />
          <a href={skillUrl(skill.id)} onClick={onPlainClick(() => props.onOpenSkill(skill.id))} className="min-w-0 truncate outline-none after:absolute after:inset-0 after:rounded-[1.1875rem] focus-visible:after:outline-2 focus-visible:after:outline-accent">
            <span data-mask="text">{skill.name}</span>
          </a>
        </h3>
        <div className="relative flex shrink-0 gap-1">
          <button type="button" aria-label={`Start a ${skill.name} timer`} className="btn size-9 min-h-9 px-0 text-text-secondary hover:bg-bg-tertiary" onClick={() => props.onStartTimer(skill.id)}>
            <Timer className="size-4" />
          </button>
          <button type="button" aria-label={`Log ${skill.name}`} className="btn btn-quiet size-9 min-h-9 px-0" onClick={() => props.onLog(skill.id)}>
            <Plus className="size-4" />
          </button>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Ring skill={skill} goal={goal} size="size-12 text-xs" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span data-mask="text" className="font-heading text-lg leading-tight font-bold whitespace-nowrap tabular-nums"><CountUp value={total(own)} as="duration" /></span>
            {streak.current > 0 && (
              <span data-mask="text" className="flex items-center gap-1 text-sm font-medium whitespace-nowrap">
                <Flame className="size-3.5 fill-streak/30 text-streak" aria-hidden />
                {streak.current}<span className="sr-only">-day streak</span>
                {streak.status === "at-risk" && <span className="text-warning">at risk</span>}
              </span>
            )}
          </p>
          <p className="text-xs text-text-secondary"><span data-mask="text">{goal?.text ?? "No goal set"}</span></p>
        </div>
      </div>
    </li>
  );
}

/** Phone, Today: a tile, two to a row. Tap it to log; the arrow opens the skill's page. */
export function SkillTile(props: SkillProps) {
  const { skill } = props;
  const { own, streak, goal } = details(props);
  return (
    <li className="card relative lift flex" style={tint(skill.color)}>
      <button type="button" onClick={() => props.onLog(skill.id)} className="flex min-w-0 flex-1 flex-col gap-2 rounded-[1.1875rem] p-3 text-left -outline-offset-2 active:opacity-70">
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
      <a href={skillUrl(skill.id)} onClick={onPlainClick(() => props.onOpenSkill(skill.id))} aria-label={`${skill.name} details`} className="btn absolute top-1 right-1 w-11 px-0 text-text-secondary">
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
    <li className="card lift flex items-center gap-3 pr-3" style={tint(skill.color)}>
      <button type="button" onClick={() => props.onLog(skill.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-[1.1875rem] p-3 text-left -outline-offset-2 active:opacity-70">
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
      <a href={skillUrl(skill.id)} onClick={onPlainClick(() => props.onOpenSkill(skill.id))} aria-label={`${skill.name} details`} className="btn w-11 px-0 text-text-secondary">
        <ChevronRight className="size-5" />
      </a>
    </li>
  );
}
