import { Lightbulb, Sparkles } from "lucide-react";
import type { ViewProps } from "./views";

/**
 * What the coach says about the week, and one thing to try. What can't wait, a streak that ends
 * today, is with "Practice next". While AI writes, the app's own words hold the place, masked.
 */
export function YourWeek({ coach: { week, pattern, status }, guest, className = "" }: Pick<ViewProps, "coach" | "guest"> & { className?: string }) {
  if (!week) return null;
  const writing = status === "writing";
  const look = writing ? "skeleton" : status === "ai" ? "fade" : "";
  return (
    <section aria-labelledby="week-title" aria-busy={writing} className={`card relative flex flex-col gap-2 ${className}`}>
      <h2 id="week-title" className="text-base font-semibold">Your week</h2>
      <p aria-hidden={writing} className={`text-[0.9375rem] leading-normal text-pretty! ${look}`}><span data-mask="text">{week}</span></p>
      {pattern && (
        <p aria-hidden={writing} className={`mt-auto flex gap-2 pt-1 text-sm text-pretty! text-text-secondary ${look}`}>
          <Lightbulb className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span><span data-mask="text">{pattern}</span></span>
        </p>
      )}
      {/* always takes its line, so nothing moves when AI's words arrive or go */}
      <p className={`flex items-center gap-1.5 text-xs text-text-secondary @min-[72rem]:absolute @min-[72rem]:top-5 @min-[72rem]:right-5 ${guest || status === "ai" ? "" : "invisible"}`}>
        <Sparkles className="size-3 shrink-0" aria-hidden />
        {guest ? "Written by the app. With an account, AI writes it." : "Written by AI, without your notes. It can be wrong."}
      </p>
    </section>
  );
}
