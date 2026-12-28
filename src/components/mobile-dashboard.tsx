"use client";

import { CalendarDays, Layers, Plus, Share, Sun } from "lucide-react";
import { useState } from "react";
import { formatDuration } from "@/lib/duration";
import { friendlyDay, plural } from "@/lib/format";
import { thisWeek, total } from "@/lib/stats";
import type { Tab } from "@/lib/tab";
import { AccountMenu } from "./account-menu";
import { MonthCalendar } from "./month-calendar";
import { CountUp } from "./motion";
import { NextUp } from "./next-up";
import { YourWeek } from "./your-week";
import { NewSession } from "./new-session";
import { TimerBar } from "./timer";
import { EmptyCard, FirstName, Main, SessionList, StreakCount, WeekDots } from "./parts";
import { SkillRow } from "./skill-cards";
import type { ViewProps } from "./views";

const TABS = [
  { id: "today", label: "Today", icon: Sun },
  { id: "skills", label: "Skills", icon: Layers },
  { id: "history", label: "History", icon: CalendarDays },
] as const satisfies readonly { id: Tab; label: string; icon: typeof Sun }[];

export function MobileDashboard(props: ViewProps) {
  const { name, skills, sessions, today, headline, streak, tab } = props;
  const [day, setDay] = useState(today);
  const onDay = sessions.filter((s) => s.practiced_on === day);
  const todays = sessions.filter((s) => s.practiced_on === today);

  const skillRows = (
    <ul className="flex flex-col gap-3">
      {skills.map((skill) => (
        <SkillRow key={skill.id} {...props} skill={skill} />
      ))}
    </ul>
  );

  function go(next: Tab) {
    props.onTab(next);
    window.scrollTo(0, 0);
  }

  return (
    <div>
      <Main className="@container flex flex-col gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-32">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">{tab === "today" ? <>Hi, <FirstName name={name} /></> : tab === "skills" ? "Skills" : "History"}</h1>
          <AccountMenu name={name} guest={props.guest} onDisplay={props.onDisplay} onExport={props.onExport} onSignOut={props.onSignOut} />
        </div>

        {tab === "today" && (
          <>
            <section aria-label="Streak" className="card relative flex flex-col items-center gap-4 bg-linear-to-b from-streak/20 to-transparent to-70% p-6 text-center">
              {props.onShare && (
                <button type="button" aria-label="Share your progress" className="round-button absolute top-2 right-2 text-text-secondary" onClick={props.onShare}>
                  <Share className="size-5" />
                </button>
              )}
              <StreakCount streak={streak} size="text-7xl" />
              <p className="text-text-secondary">{headline}</p>
              <WeekDots sessions={sessions} today={today} />
            </section>
            <NextUp {...props} className="p-4" />
            <dl className="grid grid-cols-2 gap-3">
              {[
                ["Today", total(todays)] as const,
                ["This week", total(thisWeek(sessions, today))] as const,
              ].map(([term, minutes]) => (
                <div key={term} className="card p-4">
                  <dt className="text-sm text-text-secondary">{term}</dt>
                  <dd className="font-heading text-2xl font-bold whitespace-nowrap tabular-nums @max-[19rem]:text-xl"><span data-mask="text"><CountUp value={minutes} as="duration" /></span></dd>
                </div>
              ))}
            </dl>
            <h2 className="mt-2 text-lg font-bold">Tap a skill to log</h2>
            {skillRows}
            <YourWeek {...props} className="p-4" />
          </>
        )}

        {tab === "skills" && (
          <>
            <p className="text-text-secondary">
              <span data-mask="text">{plural(skills.length, "skill")}</span> · <span data-mask="text">{formatDuration(total(sessions))}</span> practiced · best streak <span data-mask="text">{plural(streak.longest, "day")}</span>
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
              <EmptyCard>No practice on this day.</EmptyCard>
            )}
          </>
        )}
      </Main>

      {/* thumb-reach navigation, with logging as the main action */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        {props.timer ? (
          <TimerBar {...props.timer} className="absolute inset-x-4 -top-18 h-14 pr-1.5" />
        ) : (
          <NewSession floating onStart={() => props.onStartTimer()} onLog={() => props.onLog()} />
        )}
        <nav aria-label="Sections" className="grid grid-cols-3">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => go(id)}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold -outline-offset-4 aria-[current]:picked ${tab === id ? "text-accent" : "text-text-secondary"}`}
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
