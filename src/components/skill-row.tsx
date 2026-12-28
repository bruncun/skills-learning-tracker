"use client";

import { Flame, Plus, Timer } from "lucide-react";
import type { Skill } from "@/lib/data";
import { onPlainClick, skillUrl } from "@/lib/skill-url";
import { total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { CountUp } from "./motion";
import { goalFor, GoalRing, Initial, ROW } from "./parts";
import type { ViewProps } from "./views";

/** A skill, in a row like a session's. Press it to see the skill's page; the buttons at the end start a timer or log. */
export function SkillRow(props: ViewProps & { skill: Skill }) {
  const { skill, today } = props;
  const own = props.sessions.filter((s) => s.skill_id === skill.id);
  const streak = streakFor(own, today);
  const goal = goalFor(skill, own, today);
  return (
    <li className={`${ROW} relative flex min-h-14 snap-start items-center gap-3 max-md:gap-2.5 px-2 py-2`}>
      {goal ? (
        <span className="perk shrink-0"><GoalRing goal={goal} color={skill.color} label={goal.text} size="size-10 text-[0.6875rem]" /></span>
      ) : (
        <Initial skill={skill} className="perk size-10" />
      )}
      {/* enlarged text on a small phone: the time goes under the name instead of in its place */}
      <div className="flex min-w-0 flex-1 items-center gap-3 max-md:gap-2.5 @max-[19rem]:flex-col @max-[19rem]:items-stretch @max-[19rem]:gap-0">
        <div className="min-w-0 flex-1">
          <h3 className="font-sans text-[0.9375rem] font-medium tracking-normal">
            <a href={skillUrl(skill.id)} onClick={onPlainClick(() => props.onOpenSkill(skill.id))} className="block truncate outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent">
              <span data-mask="text">{skill.name}</span>
            </a>
          </h3>
          <p className="text-sm text-text-secondary">
            {/* a total goal's progress is the time next to it */}
            <span className="block truncate"><span data-mask="text">{!goal ? "No goal set" : skill.goal_type === "weekly" ? goal.text : `Goal: ${skill.goal_hours}h`}</span></span>
          </p>
        </div>
        <div className="shrink-0 text-right @max-[19rem]:flex @max-[19rem]:items-center @max-[19rem]:gap-2">
          <p className="font-heading font-medium text-nowrap! tabular-nums"><span data-mask="text"><CountUp value={total(own)} as="duration" /></span></p>
          {streak.current > 0 && (
            <p className="flex items-center justify-end gap-0.5 text-xs text-text-secondary">
              {/* an empty flame is a streak still to keep today. "Practice next" says so in words */}
              <Flame className={`size-3.5 text-streak ${streak.status === "at-risk" ? "" : "fill-streak"}`} aria-hidden />
              <span data-mask="text">{streak.current}<span className="sr-only">{`-day streak${streak.status === "at-risk" ? ", at risk" : ""}`}</span></span>
            </p>
          )}
        </div>
      </div>
      <div className="relative -mr-1 flex shrink-0">
        <button type="button" aria-label={`Start a ${skill.name} timer`} className="btn btn-bare btn-sm btn-icon max-md:hidden" onClick={() => props.onStartTimer(skill.id)}>
          <Timer className="size-4" />
        </button>
        <button type="button" aria-label={`Log ${skill.name}`} className="btn btn-bare btn-sm btn-icon" onClick={() => props.onLog(skill.id)}>
          <Plus className="size-4" />
        </button>
      </div>
    </li>
  );
}
