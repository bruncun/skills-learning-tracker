"use client";

import { CalendarDays, Layers, Plus, Sun } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { formatDuration } from "@/lib/duration";
import { friendlyDay, plural } from "@/lib/format";
import { total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { savedTab, saveTab, type Tab } from "@/lib/tab";
import { AccountMenu } from "./account-menu";
import { MonthCalendar } from "./month-calendar";
import { SessionList, SkillRow, StreakCount, WeekDots } from "./parts";
import { TimerBar } from "./timer";
import type { ViewProps } from "./views";

const TABS = [
  { id: "today", label: "Today", icon: Sun },
  { id: "skills", label: "Skills", icon: Layers },
  { id: "history", label: "History", icon: CalendarDays },
] as const satisfies readonly { id: Tab; label: string; icon: typeof Sun }[];
const never = () => () => {};

/** `only` pins a tab, for the placeholder, which renders all three. */
export function MobileDashboard(props: ViewProps & { only?: Tab }) {
  const { name, skills, sessions, today, weekStart, headline } = props;
  const saved = useSyncExternalStore(never, savedTab, () => "today" as const);
  const [picked, setTab] = useState<Tab | null>(null);
  const tab = props.only ?? picked ?? saved;
  const [day, setDay] = useState(today);
  const days = sessions.map((s) => s.practiced_on);
  const streak = props.knownStreak ?? streakFor(days, today);
  const onDay = sessions.filter((s) => s.practiced_on === day);
  const todays = sessions.filter((s) => s.practiced_on === today);

  const skillRows = (
    <ul className="flex flex-col gap-3">
      {skills.map((skill) => (
        <SkillRow key={skill.id} skill={skill} sessions={sessions} weekStart={weekStart} today={today} onOpen={() => props.onOpenSkill(skill.id)} onTimer={() => props.onStartTimer(skill.id)} onLog={() => props.onLog(skill.id)} />
      ))}
    </ul>
  );

  function go(next: Tab) {
    setTab(next);
    saveTab(next);
    window.scrollTo(0, 0);
  }

  return (
    <div>
      <main className="flex flex-col gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-32">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">{tab === "today" ? <>Hi, <span data-mask={name ? undefined : "text"}>{name.split(" ")[0] || "there"}</span></> : tab === "skills" ? "Skills" : "History"}</h1>
          <AccountMenu name={name} guest={props.guest} onSignOut={props.onSignOut} />
        </div>

        {tab === "today" && (
          <>
            <section aria-label="Streak" className="card flex flex-col items-center gap-4 bg-linear-to-b from-streak/20 to-transparent to-70% p-6 text-center">
              <StreakCount streak={streak} size="text-7xl" />
              <p className="text-text-secondary">{headline}</p>
              <WeekDots days={days} weekStart={weekStart} today={today} />
            </section>
            <dl className="grid grid-cols-2 gap-3">
              {[
                ["Today", formatDuration(total(todays))],
                ["This week", formatDuration(total(sessions.filter((s) => s.practiced_on >= weekStart)))],
              ].map(([term, value]) => (
                <div key={term} className="card p-4">
                  <dt className="text-sm text-text-secondary">{term}</dt>
                  <dd className="font-heading text-2xl font-bold tabular-nums"><span data-mask="text">{value}</span></dd>
                </div>
              ))}
            </dl>
            <h2 className="mt-2 text-lg font-bold">Tap a skill to log</h2>
            {skillRows}
          </>
        )}

        {tab === "skills" && (
          <>
            <p className="text-text-secondary">
              {plural(skills.length, "skill")} · <span data-mask="text">{formatDuration(total(sessions))}</span> practiced · best streak <span data-mask="text">{plural(streak.longest, "day")}</span>
            </p>
            {skillRows}
            <button type="button" className="btn btn-quiet min-h-12" onClick={props.onAddSkill}>
              <Plus className="size-4" aria-hidden /> Add skill
            </button>
          </>
        )}

        {tab === "history" && (
          <>
            <MonthCalendar sessions={sessions} today={today} selected={day} onSelect={setDay} />
            <h2 className="mt-2 flex items-baseline justify-between text-lg font-bold">
              {friendlyDay(day, today)}
              <span data-mask="text" className="text-sm font-medium text-text-secondary">{onDay.length ? formatDuration(total(onDay)) : ""}</span>
            </h2>
            {onDay.length ? (
              <SessionList sessions={onDay} skills={skills} today={today} onOpen={props.onOpenSession} />
            ) : (
              <p className="card p-6 text-center text-text-secondary">No practice on this day.</p>
            )}
          </>
        )}
      </main>

      {/* thumb-reach navigation, with logging as the main action */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <button
          type="button"
          aria-label="Log session"
          className="btn btn-primary absolute -top-18 right-4 size-14 rounded-full px-0"
          onClick={() => props.onLog()}
        >
          <Plus className="size-7" strokeWidth={2.5} />
        </button>
        {props.timer && <TimerBar {...props.timer} className="absolute -top-18 right-21 left-4 h-14" />}
        <nav aria-label="Sections" className="grid grid-cols-3">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => go(id)}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold -outline-offset-4 ${tab === id ? "text-accent" : "text-text-secondary"}`}
            >
              <Icon className="size-6" aria-hidden />
              {label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
