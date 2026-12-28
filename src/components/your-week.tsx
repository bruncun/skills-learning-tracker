import { Flame, Sparkles } from "lucide-react";
import type { ViewProps } from "./views";

/** What the coach says. While AI writes, the app's own words hold the place, masked. */
export function YourWeek({ coach: { week, pattern, nudge, status }, guest, className = "" }: Pick<ViewProps, "coach" | "guest"> & { className?: string }) {
  if (!week) return null;
  const writing = status === "writing";
  return (
    <section aria-labelledby="week-title" className={`card flex flex-col ${className}`}>
      <h2 id="week-title" className="flex items-center gap-2 text-lg font-bold">
        <Sparkles className="size-4 text-accent" aria-hidden /> Your week
      </h2>
      <div aria-busy={writing} className={`mt-2 grid gap-3 leading-relaxed text-pretty @min-[45rem]:grid-cols-2 @min-[45rem]:gap-10 ${writing ? "skeleton" : status === "ai" ? "fade" : ""}`}>
        <p aria-hidden={writing}><span data-mask="text">{week}</span></p>
        <div aria-hidden={writing} className="flex flex-col gap-3">
          {nudge && (
            <p className="flex gap-2 font-medium">
              <Flame className="mt-1 size-4 shrink-0 text-streak" aria-hidden />
              <span><span data-mask="text">{nudge}</span></span>
            </p>
          )}
          {pattern && <p><span data-mask="text">{pattern}</span></p>}
        </div>
      </div>
      {/* keeps its line, so nothing moves when AI's words arrive or go */}
      <p className="mt-auto min-h-11 pt-3 @min-[45rem]:min-h-8 text-xs text-text-secondary">
        {guest && "The app wrote this for the demo. With an account, AI writes it."}
        {status === "ai" && "Written by AI from your skills, goals and practice times, never your notes. It can be wrong."}
      </p>
    </section>
  );
}
