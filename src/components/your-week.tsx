import { Lightbulb, Sparkles } from "lucide-react";
import { addDays, mondayOf } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { thisWeek, total } from "@/lib/stats";
import { CountUp } from "./motion";
import type { ViewProps } from "./views";
import { WeekChart } from "./week-chart";

/**
 * The week in numbers, a chart and a sentence, and one thing to try. What can't wait, a streak that
 * ends today, is with "Practice next". While AI writes, the app's own words hold the place, masked.
 */
export function YourWeek({ coach: { week, pattern, status }, skills, sessions, today, guest, className = "" }: Pick<ViewProps, "coach" | "skills" | "sessions" | "today" | "guest"> & { className?: string }) {
  if (!week) return null;
  const writing = status === "writing";
  const look = writing ? "skeleton" : status === "ai" ? "fade" : "";
  // as many lines as the longest that AI may write (ROOM in summary.ts), so its words don't move what's below
  const room = guest ? "" : "min-h-[3lh] @min-[72rem]:min-h-[2lh]";
  const monday = mondayOf(today);
  const lastWeek = total(sessions.filter((s) => s.practiced_on >= addDays(monday, -7) && s.practiced_on < monday));
  return (
    <section aria-labelledby="week-title" aria-busy={writing} className={`card tinted relative flex flex-col gap-2 [--tint:var(--color-heatmap-medium)] ${className}`}>
      <h2 id="week-title" className="text-lg font-medium">Your week</h2>
      <div className="flex items-end gap-3 @max-[17rem]:flex-col @max-[17rem]:items-stretch">
        <dl className="w-32 shrink-0 self-center @max-[17rem]:self-start">
          <dt className="sr-only">This week</dt>
          <dd className="font-heading text-2xl font-bold whitespace-nowrap tabular-nums"><span data-mask="text"><CountUp value={total(thisWeek(sessions, today))} as="duration" /></span></dd>
          <dt className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary">
            <span aria-hidden className="size-2.5 rounded-sm bg-heatmap-empty" /> Last week
          </dt>
          <dd className="text-sm font-medium"><span data-mask="text">{lastWeek ? formatDuration(lastWeek) : "None"}</span></dd>
        </dl>
        <WeekChart skills={skills} sessions={sessions} today={today} />
      </div>
      <p aria-hidden={writing} className={`text-[0.9375rem] leading-snug text-pretty! ${room} ${look}`}><span data-mask="text">{week}</span></p>
      {pattern && (
        <p aria-hidden={writing} className={`mt-auto flex gap-2 text-sm text-pretty! text-text-secondary ${room} ${look}`}>
          <Lightbulb className="mt-px size-4 shrink-0 fill-streak/30 text-streak" aria-hidden />
          <span><span data-mask="text">{pattern}</span></span>
        </p>
      )}
      {/* always takes its line, so nothing moves when AI's words arrive or go */}
      <p className={`flex items-center gap-1.5 text-xs text-text-secondary @min-[72rem]:absolute @min-[72rem]:top-5 @min-[72rem]:right-6 ${guest || status === "ai" ? "" : "invisible"}`}>
        <Sparkles className="size-3 shrink-0" aria-hidden />
        {guest ? "Written by the app. With an account, AI writes it." : "Written by AI, without your notes. It can be wrong."}
      </p>
    </section>
  );
}
