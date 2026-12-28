import { Flame, Sparkles } from "lucide-react";
import type { ViewProps } from "./views";

/** What the coach says. While AI writes, the app's own words hold the place, masked. */
export function YourWeek({ coach: { week, pattern, nudge, status }, guest, className = "" }: Pick<ViewProps, "coach" | "guest"> & { className?: string }) {
  if (!week) return null;
  const writing = status === "writing";
  return (
    <section aria-labelledby="week-title" className={`card relative flex flex-col ${className}`}>
      <h2 id="week-title" className="flex items-center gap-2 text-lg font-bold">
        <Sparkles className="size-4 text-accent" aria-hidden /> Your week
      </h2>
      <div aria-busy={writing} className={`mt-1.5 flex flex-col gap-1.5 text-[0.9375rem] leading-snug *:text-pretty! ${writing ? "skeleton" : status === "ai" ? "fade" : ""}`}>
        <p aria-hidden={writing}><span data-mask="text">{week}</span></p>
        {nudge && (
            <p aria-hidden={writing} className="flex gap-2 font-medium">
              <Flame className="mt-0.5 size-4 shrink-0 text-streak" aria-hidden />
              <span><span data-mask="text">{nudge}</span></span>
            </p>
          )}
          {pattern && <p aria-hidden={writing}><span data-mask="text">{pattern}</span></p>}
      </div>
      {/* always takes its line, so nothing moves when AI's words arrive or go */}
      <p className={`mt-auto pt-2 text-xs text-text-secondary @min-[72rem]:absolute @min-[72rem]:top-5.5 @min-[72rem]:right-5 @min-[72rem]:pt-0 ${guest || status === "ai" ? "" : "invisible"}`}>
        {guest ? "Written by the app. With an account, AI writes it." : "By AI, which never sees your notes. It can be wrong."}
      </p>
    </section>
  );
}
