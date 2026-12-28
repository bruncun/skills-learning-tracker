import { Check, Plus, Timer } from "lucide-react";
import { Dot, LastDays, tint } from "./parts";
import type { ViewProps } from "./views";

/**
 * What to practice next. When a streak ends today, the coach says why instead: both pick the skill
 * with the longest one. Stays in place when there is nothing left to suggest, so the page doesn't move.
 */
export function NextUp({ suggestion, sessions, today, coach: { nudge, status }, guest, onStartTimer, onLog, className = "" }: Pick<ViewProps, "suggestion" | "sessions" | "today" | "coach" | "guest" | "onStartTimer" | "onLog"> & { className?: string }) {
  if (!suggestion) {
    return (
      <section aria-label="Practice next" className={`card flex flex-col justify-center gap-3 ${className}`}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent">
          <Check className="size-5" strokeWidth={3} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-semibold"><span data-mask="text">All done for today</span></p>
          <p className="text-sm text-text-secondary"><span data-mask="text">You&apos;ve practiced every skill.</span></p>
        </div>
      </section>
    );
  }
  const { skill, reason } = suggestion;
  const writing = nudge !== "" && status === "writing";
  return (
    <section aria-labelledby="next-title" className={`card tinted flex flex-col justify-between gap-3 ${className}`} style={tint(skill.color)}>
      <div className="min-w-0">
        <h2 id="next-title" className="text-sm font-medium text-text-secondary">Practice next</h2>
        <p className="font-heading mt-1 flex items-center gap-2 text-xl font-semibold">
          <Dot color={skill.color} />
          <span className="min-w-0 truncate"><span data-mask="text">{skill.name}</span></span>
        </p>
        <p aria-busy={writing} className={`mt-1 text-sm text-pretty! text-text-secondary ${writing ? "skeleton" : ""} ${nudge && !guest ? "max-md:min-h-[2lh] max-md:@max-[21.5rem]:min-h-[3lh]" : ""}`}>
          <span aria-hidden={writing} data-mask="text">{nudge || reason}</span>
        </p>
      </div>
      <LastDays skill={skill} sessions={sessions} today={today} className="mt-auto max-md:hidden" />
      <div className="flex gap-2">
        <button type="button" aria-label={`Start timer for ${skill.name}`} className="btn btn-quiet btn-sm flex-1" onClick={() => onStartTimer(skill.id)}>
          <Timer className="size-4" aria-hidden /> Timer
        </button>
        <button type="button" aria-label={`Log session for ${skill.name}`} className="btn btn-quiet btn-sm flex-1" onClick={() => onLog(skill.id)}>
          <Plus className="size-4" aria-hidden /> Log
        </button>
      </div>
    </section>
  );
}
