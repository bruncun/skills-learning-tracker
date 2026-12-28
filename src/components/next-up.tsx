import { Check, Plus, Sparkles, Timer } from "lucide-react";
import { plural } from "@/lib/format";
import { DAYS, type Insights as InsightData, sessionsMissing } from "@/lib/insights";
import { formatDuration } from "@/lib/duration";
import { Dot } from "./parts";
import { tint } from "./skill-cards";
import type { ViewProps } from "./views";

const BUTTON = "btn btn-quiet max-md:w-11 max-md:px-0"; // only the icon fits on a phone

/** What to practice next. Stays in place when there is nothing left to suggest, so the page doesn't move. */
export function NextUp({ suggestion, onStartTimer, onLog, className = "" }: Pick<ViewProps, "suggestion" | "onStartTimer" | "onLog"> & { className?: string }) {
  if (!suggestion) {
    return (
      <section aria-label="Practice next" className={`card flex min-h-29 md:min-h-24 items-center gap-3 ${className}`}>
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
    <section aria-labelledby="next-title" className={`card flex min-h-29 md:min-h-24 items-center justify-between gap-3 ${className}`} style={tint(skill.color)}>
      <div className="min-w-0">
        <h2 id="next-title" className="text-xs font-medium text-text-secondary">Practice next</h2>
        <p className="font-heading flex items-center gap-2 text-lg font-bold">
          <Dot color={skill.color} />
          <span className="min-w-0 truncate"><span data-mask="text">{skill.name}</span></span>
        </p>
        <p className="line-clamp-2 text-sm text-text-secondary"><span data-mask="text">{reason}</span></p>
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
export function Insights({ insights, coach, guest, sessions, today, className = "" }: Pick<ViewProps, "insights" | "coach" | "guest" | "sessions" | "today"> & { className?: string }) {
  if (!insights) {
    return (
      <section aria-labelledby="insights-title" className={`card grid items-start gap-4 md:grid-cols-2 md:gap-8 ${className}`}>
        <div>
          <h2 id="insights-title" className="mb-1 text-lg font-bold">Last four weeks</h2>
          <p className="text-sm text-text-secondary">
            <span data-mask="text">Log {plural(sessionsMissing(sessions, today), "more session")}</span> to see your habits here. After that, AI can write about your week and your notes.
          </p>
        </div>
        {coach.week && <Week coach={coach} guest={guest} canAsk={false} />}
      </section>
    );
  }
  const { days, comparison, weekdays, strongest, skills } = insights;
  return (
    <section aria-labelledby="insights-title" className={`card grid gap-6 md:grid-cols-2 md:gap-8 ${className}`}>
      <div className="flex min-w-0 flex-col">
        <h2 id="insights-title" className="text-lg font-bold">Last four weeks</h2>
        <p className="text-sm text-text-secondary">
          <span data-mask="text">Practiced on {days} of {DAYS} days{comparison && `, ${comparison}`}.</span>
        </p>
        <div className="mt-5 grid grow gap-6 lg:grid-cols-2">
          <Weekdays weekdays={weekdays} strongest={strongest} />
          <SkillShares skills={skills} />
        </div>
      </div>
      <Week coach={coach} guest={guest} canAsk />
    </section>
  );
}

function Weekdays({ weekdays, strongest }: Pick<InsightData, "weekdays" | "strongest">) {
  const top = Math.max(...weekdays.map((d) => d.minutes));
  return (
    <div className="flex flex-col">
      <h3 className="mb-3 text-sm font-semibold"><span data-mask="text">{strongest ? `${strongest} is your strongest day` : "Time by weekday"}</span></h3>
      <ul className="grid min-h-28 grow grid-cols-7 gap-1.5 text-center text-xs text-text-secondary">
        {weekdays.map(({ name, minutes }) => (
          <li key={name} className="group relative flex flex-col gap-1.5">
            <span className="flex grow items-end justify-center">
              <span
                data-mask="shape"
                className={`w-full max-w-6 rounded-t-[4px] ${minutes === 0 ? "bg-border" : name === strongest || !strongest ? "bg-accent" : "bg-accent/40"}`}
                style={{ height: minutes ? `${(minutes / top) * 100}%` : 2, minHeight: minutes ? 4 : 2 }}
              />
            </span>
            <span aria-hidden>{name.charAt(0)}</span>
            <span className="sr-only">{name}: {minutes ? formatDuration(minutes) : "no practice"}</span>
            <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 z-10 hidden -translate-x-1/2 rounded-lg bg-text-primary px-3 py-2 whitespace-nowrap text-bg-primary shadow-lg group-hover:block">
              <strong className="font-semibold">{minutes ? formatDuration(minutes) : "No practice"}</strong> · {name}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SkillShares({ skills }: Pick<InsightData, "skills">) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold">Time by skill</h3>
      <div aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {skills.map(({ name, color, minutes }) => (
          <span key={name} data-mask="shape" className="min-w-1" style={{ flexGrow: minutes, flexBasis: 0, background: color }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-col gap-2 text-sm">
        {skills.map(({ name, color, minutes }) => (
          <li key={name} className="flex items-center gap-2">
            <Dot color={color} className="size-2.5" />
            <span className="min-w-0 flex-1 truncate"><span data-mask="text">{name}</span></span>
            <span className="text-text-secondary tabular-nums"><span data-mask="text">{formatDuration(minutes)}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const WHY: Partial<Record<ViewProps["coach"]["status"], string>> = {
  off: "AI can write this from your notes too. It sends four weeks of skills, times and notes to a service that won't train on them.",
  changed: "Your practice has changed since AI wrote about it.",
  failed: "AI couldn't be reached, so the app wrote this.",
  "used-up": "AI has reached its limit for now, so the app wrote this.",
};
const ASK: Partial<Record<ViewProps["coach"]["status"], string>> = { off: "Write it with AI", changed: "Update with AI", failed: "Try again" };

/** Tall enough for most weeks, so the page doesn't move when AI's words replace the app's. */
function Week({ coach: { week, pattern, status, ask, turnOff }, guest, canAsk }: Pick<ViewProps, "coach" | "guest"> & { canAsk: boolean }) {
  const writing = status === "writing";
  return (
    <div className="flex flex-col rounded-2xl bg-accent-subtle p-5 max-md:min-h-96 md:min-h-80">
      <h3 className="flex items-center gap-2 font-semibold">
        <Sparkles className="size-4 text-accent" aria-hidden /> Your week
      </h3>
      <div role="status">
        {writing && <p className="sr-only">AI is writing about your week.</p>}
        <div key={status} aria-hidden={writing} className={`mt-3 flex flex-col gap-3 text-[0.9375rem] leading-relaxed text-pretty ${writing ? "skeleton" : status === "done" ? "fade" : ""}`}>
          <p><span data-mask="text">{week}</span></p>
          {pattern && <p><span data-mask="text">{pattern}</span></p>}
        </div>
      </div>
      <div className="mt-auto pt-4 text-xs text-text-secondary">
        {guest ? (
          "An example, written for this demo. With an account, AI can write yours from your own notes."
        ) : status === "done" ? (
          <p>
            Written by AI, so it can be wrong.{" "}
            <button type="button" className="font-semibold text-accent hover:underline" onClick={turnOff}>Turn AI off</button>
          </p>
        ) : canAsk && (
          <>
            {WHY[status]}
            {ASK[status] && <button type="button" className="btn btn-quiet mt-3 flex bg-surface text-sm" onClick={ask}>{ASK[status]}</button>}
          </>
        )}
      </div>
    </div>
  );
}
