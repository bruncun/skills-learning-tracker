"use client";

import { ChevronRight, Flame, Plus, Timer } from "lucide-react";
import type { Skill } from "@/lib/data";
import { formatDuration } from "@/lib/duration";
import { plural } from "@/lib/format";
import { onPlainClick, skillUrl } from "@/lib/skill-url";
import { total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { CountUp } from "./motion";
import { Dot, goalFor, GoalRing, ProgressRing } from "./parts";
import type { ViewProps } from "./views";

type SkillProps = ViewProps & { skill: Skill };

function details({ skill, sessions, today }: SkillProps) {
  const own = sessions.filter((s) => s.skill_id === skill.id);
  return { own, streak: streakFor(own, today), goal: goalFor(skill, own, today) };
}

export const tint = (color: string) => ({ backgroundImage: `linear-gradient(145deg, color-mix(in srgb, ${color} 14%, transparent), transparent 55%)` });

/** Desktop: a roomy card. Click it to see the skill's page. */
export function SkillCard(props: SkillProps) {
  const { skill } = props;
  const { own, streak, goal } = details(props);
  return (
    <li className="card relative flex flex-col gap-4 p-5 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5" style={tint(skill.color)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <Dot color={skill.color} />
            <a href={skillUrl(skill.id)} onClick={onPlainClick(() => props.onOpenSkill(skill.id))} className="min-w-0 truncate outline-none after:absolute after:inset-0 after:rounded-[1.1875rem] focus-visible:after:outline-2 focus-visible:after:outline-accent">
              <span data-mask="text">{skill.name}</span>
            </a>
          </h3>
          <p className="font-heading mt-2 text-3xl font-bold tabular-nums"><span data-mask="text"><CountUp value={total(own)} as="duration" /></span></p>
          <p className="text-sm text-text-secondary"><span data-mask="text">{plural(own.length, "session")}</span></p>
        </div>
        {goal && <GoalRing goal={goal} color={skill.color} />}
      </div>
      <p className="text-sm text-text-secondary"><span data-mask="text">{goal?.text ?? "No goal set"}</span></p>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
        <p data-mask="text" className="flex items-center gap-1.5 text-sm font-medium">
          <Flame className={`size-4 ${streak.current ? "fill-streak/30 text-streak" : "text-text-tertiary"}`} aria-hidden />
          {streak.current ? `${streak.current}-day streak` : "No streak yet"}
          {streak.status === "at-risk" && <span className="text-warning">at risk</span>}
        </p>
        <div className="relative flex gap-3">
          <button type="button" aria-label={`Start a ${skill.name} timer`} className="btn w-11 px-0 text-text-secondary hover:bg-bg-tertiary" onClick={() => props.onStartTimer(skill.id)}>
            <Timer className="size-5" />
          </button>
          <button type="button" aria-label={`Log ${skill.name}`} className="btn btn-quiet w-11 px-0" onClick={() => props.onLog(skill.id)}>
            <Plus className="size-5" />
          </button>
        </div>
      </div>
    </li>
  );
}

/** Phone: a row. Tap it to log; the arrow opens the skill's page. */
export function SkillRow(props: SkillProps) {
  const { skill } = props;
  const { own, streak, goal } = details(props);
  return (
    <li className="card flex items-center gap-3 pr-3" style={tint(skill.color)}>
      <button type="button" onClick={() => props.onLog(skill.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-[1.1875rem] p-3 text-left -outline-offset-2 active:opacity-70">
        <span aria-hidden className="scale-90">
          {goal ? (
            <GoalRing goal={goal} color={skill.color} label={goal.text} />
          ) : (
            <ProgressRing value={0} color={skill.color} label="No goal set"><Plus className="size-5" aria-hidden /></ProgressRing>
          )}
        </span>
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
