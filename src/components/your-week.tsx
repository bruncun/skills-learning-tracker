import { formatDuration } from "@/lib/duration";
import { lastWeek, thisWeek, total } from "@/lib/stats";
import { CoachText } from "./coach-text";
import { CountUp } from "./motion";
import type { ViewProps } from "./views";
import { WeekChart } from "./week-chart";

/** The week in numbers, a chart, and what those don't say. A streak that ends today is with "Practice next". */
export function YourWeek({ coach, skills, sessions, today, className = "" }: Pick<ViewProps, "coach" | "skills" | "sessions" | "today"> & { className?: string }) {
  if (!coach.week) return null;
  const before = total(lastWeek(sessions, today));
  return (
    <section aria-labelledby="week-title" aria-busy={coach.status === "writing"} className={`card tinted flex flex-col justify-between gap-3 [--tint:var(--color-heatmap-medium)] ${className}`}>
      <div className="flex items-end gap-3 @max-[17rem]:flex-col @max-[17rem]:items-stretch">
        <div className="w-32 shrink-0 @max-[17rem]:self-start">
          <h2 id="week-title" className="mb-2 text-lg font-medium">Your week</h2>
          <dl>
            <dt className="sr-only">This week</dt>
            <dd className="font-heading text-2xl font-bold whitespace-nowrap tabular-nums"><span data-mask="text"><CountUp value={total(thisWeek(sessions, today))} as="duration" /></span></dd>
            <dt className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary">
              <span aria-hidden className="size-2.5 rounded-sm bg-heatmap-empty" /> Last week
            </dt>
            <dd className="text-sm font-medium"><span data-mask="text">{before ? formatDuration(before) : "None"}</span></dd>
          </dl>
        </div>
        <WeekChart skills={skills} sessions={sessions} today={today} />
      </div>
      <CoachText coach={coach} room="min-h-[3lh] @min-[21.5rem]:min-h-[2lh]">{coach.week}</CoachText>
    </section>
  );
}
