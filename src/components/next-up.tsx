import { Check, Plus, Timer } from "lucide-react";
import { Dot } from "./parts";
import { tint } from "./skill-cards";
import type { ViewProps } from "./views";

const BUTTON = "btn btn-quiet max-md:w-11 max-md:px-0"; // only the icon fits on a phone

/** What to practice next. Stays in place when there is nothing left to suggest, so the page doesn't move. */
export function NextUp({ suggestion, onStartTimer, onLog, className = "" }: Pick<ViewProps, "suggestion" | "onStartTimer" | "onLog"> & { className?: string }) {
  if (!suggestion) {
    return (
      <section aria-label="Practice next" className={`card flex min-h-24 items-center gap-3 ${className}`}>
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
  return (
    <section aria-labelledby="next-title" className={`card flex min-h-24 items-center justify-between gap-3 ${className}`} style={tint(skill.color)}>
      <div className="min-w-0">
        <h2 id="next-title" className="text-xs font-medium text-text-secondary">Practice next</h2>
        <p className="font-heading flex items-center gap-2 text-lg font-bold">
          <Dot color={skill.color} />
          <span className="min-w-0 truncate"><span data-mask="text">{skill.name}</span></span>
        </p>
        <p className="truncate text-sm text-text-secondary"><span data-mask="text">{reason}</span></p>
      </div>
      <div className="flex shrink-0 gap-2 md:gap-3">
        <button type="button" aria-label={`Start timer for ${skill.name}`} className={BUTTON} onClick={() => onStartTimer(skill.id)}>
          <Timer className="size-5 md:size-4" aria-hidden /> <span className="hidden md:inline">Start timer</span>
        </button>
        <button type="button" aria-label={`Log session for ${skill.name}`} className={BUTTON} onClick={() => onLog(skill.id)}>
          <Plus className="size-5 md:size-4" aria-hidden /> <span className="hidden md:inline">Log session</span>
        </button>
      </div>
    </section>
  );
}
