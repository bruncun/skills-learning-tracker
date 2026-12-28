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
import { SkillRow, SkillTile } from "./skill-cards";
import { SignUp } from "./top-bar";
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

  function go(next: Tab) {
    props.onTab(next);
    window.scrollTo(0, 0);
  }

  return (
    <div>
      <Main className={`@container flex flex-col gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] ${props.timer ? "pb-44" : "pb-28"}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold">{tab === "today" ? <>Hi, <FirstName name={name} /></> : tab === "skills" ? "Skills" : "History"}</h1>
            {props.guest && <p className="text-xs text-text-secondary">Made-up data. Change anything.</p>}
          </div>
          {props.guest && <SignUp className="rounded-full" />}
          <AccountMenu name={name} guest={props.guest} onDisplay={props.onDisplay} onExport={props.onExport} onSignOut={props.onSignOut} />
        </div>

        {tab === "today" && (
          <>
            <section aria-label="Streak" className="card relative flex flex-col gap-3 tinted p-4 [--tint:var(--color-streak)]">
              {props.onShare && (
                <button type="button" aria-label="Share your progress" className="round-button absolute top-1.5 right-1.5 text-text-secondary" onClick={props.onShare}>
                  <Share className="size-5" />
                </button>
              )}
              <div className="pr-10">
                <StreakCount streak={streak} size="text-5xl leading-none" />
                <p className="mt-1 text-sm text-text-secondary">{headline}</p>
              </div>
              <WeekDots sessions={sessions} today={today} />
            </section>
            <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-3 @max-[19rem]:grid-cols-1">
              <NextUp {...props} className="p-4" />
              <dl className="grid gap-3">
                {[
                  ["Today", total(todays)] as const,
                  ["This week", total(thisWeek(sessions, today))] as const,
                ].map(([term, minutes]) => (
                  <div key={term} className="card flex flex-col justify-center px-4 py-2.5">
                    <dt className="text-xs text-text-secondary">{term}</dt>
                    <dd className="font-heading text-lg font-semibold whitespace-nowrap tabular-nums"><span data-mask="text"><CountUp value={minutes} as="duration" /></span></dd>
                  </div>
                ))}
              </dl>
            </div>
            <h2 className="mt-1 text-base font-semibold">Tap a skill to log</h2>
            <ul className="grid grid-cols-2 gap-3 @max-[19rem]:grid-cols-1">
              {skills.map((skill) => <SkillTile key={skill.id} {...props} skill={skill} />)}
            </ul>
            <YourWeek {...props} className="p-4" />
          </>
        )}

        {tab === "skills" && (
          <>
            <p className="text-text-secondary">
              <span data-mask="text">{plural(skills.length, "skill")}</span> · <span data-mask="text">{formatDuration(total(sessions))}</span> practiced · best streak <span data-mask="text">{plural(streak.longest, "day")}</span>
            </p>
            <ul className="flex flex-col gap-2.5">
              {skills.map((skill) => <SkillRow key={skill.id} {...props} skill={skill} />)}
            </ul>
            <button type="button" className="btn btn-quiet min-h-12" onClick={props.onAddSkill}>
              <Plus className="size-4" aria-hidden /> Add skill
            </button>
          </>
        )}

        {tab === "history" && (
          <>
            <MonthCalendar sessions={sessions} today={today} selected={day} onSelect={setDay} />
            <h2 className="mt-2 flex items-baseline justify-between text-base font-semibold">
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

      {/* thumb-reach navigation, floating clear of the browser's own bar, with logging as the main action */}
      <div className="dock flex flex-col gap-2">
        {props.timer && <TimerBar {...props.timer} className="h-13 pr-1" />}
        <div className="flex gap-2">
        <nav aria-label="Sections" className="glass grid flex-1 grid-cols-3 rounded-full p-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => go(id)}
              className={`flex min-h-13.5 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold -outline-offset-2 aria-[current]:picked ${tab === id ? "bg-accent/12 text-accent" : "text-text-secondary"}`}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </button>
          ))}
        </nav>
        <NewSession floating timer={props.timer} onStart={() => props.onStartTimer()} onLog={() => props.onLog()} />
        </div>
      </div>
    </div>
  );
}
