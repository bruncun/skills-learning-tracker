import { Check, Plus, Sparkles, Timer } from "lucide-react";
import { plural } from "@/lib/format";
import { sessionsMissing } from "@/lib/insights";
import { Dot, Stat } from "./parts";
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

/** Says what is missing until there is enough practice, so people know the section exists. */
export function Insights({ insights, summary, guest, sessions, today, className = "" }: Pick<ViewProps, "insights" | "summary" | "guest" | "sessions" | "today"> & { className?: string }) {
  if (!insights) {
    return (
      <section aria-labelledby="insights-title" className={`card ${className}`}>
        <h2 id="insights-title" className="mb-1 text-lg font-bold">Last four weeks</h2>
        <p className="text-sm text-text-secondary">
          <span data-mask="text">Log {plural(sessionsMissing(sessions, today), "more session")}</span> to see your habits here and have AI sum up your notes.
        </p>
      </section>
    );
  }
  return (
    <section aria-labelledby="insights-title" className={`card ${className}`}>
      <h2 id="insights-title" className="mb-3 text-lg font-bold">Last four weeks</h2>
      <dl className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {insights.map(({ label, value, detail }) => (
          <Stat key={label} term={label} detail={detail}>{value}</Stat>
        ))}
      </dl>
      <div className="mt-4 border-t border-border-subtle pt-4">
        <div role="status">
          {summary.status === "done" && (
            <>
              <p className="fade max-w-prose text-pretty">{summary.text}</p>
              <p className="mt-2 text-xs text-text-secondary">{guest ? "An example, written for this demo." : "Written by AI from your notes, so it can be wrong. You can get a new one tomorrow."}</p>
            </>
          )}
          {summary.status === "failed" && <p className="mb-3 text-sm text-error">Couldn&apos;t write a summary. Try again later.</p>}
          {summary.status === "used-up" && <p className="text-sm text-text-secondary">No more AI summaries for now. Try again another day.</p>}
        </div>
        {summary.status !== "done" && summary.status !== "used-up" && (
          <div className="flex flex-col items-start gap-x-4 gap-y-2 md:flex-row md:items-center">
            <button type="button" className="btn btn-quiet shrink-0" aria-disabled={summary.status === "writing"} onClick={summary.status === "writing" ? undefined : summary.ask}>
              <Sparkles className="size-4" aria-hidden /> {summary.status === "writing" ? "Writing…" : guest ? "See an example summary" : "Sum up my notes"}
            </button>
            <p className="text-sm text-text-secondary">
              {guest ? "With an account, AI writes one from your own notes." : "Sends these four weeks of skills, times and notes to an AI service that won't train on them."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
