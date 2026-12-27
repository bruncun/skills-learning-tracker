"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { formatDuration } from "@/lib/duration";
import { plural } from "@/lib/format";
import { total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { AccountMenu } from "./account-menu";
import { Heatmap } from "./heatmap";
import { SessionList, SkillCard, StreakCount, WeekDots } from "./parts";
import { Logo } from "./ui";
import type { ViewProps } from "./views";

export function DesktopDashboard(props: ViewProps) {
  const { name, skills, sessions, today, weekStart, headline } = props;
  const [shown, setShown] = useState(6);
  const days = sessions.map((s) => s.practiced_on);
  const streak = props.knownStreak ?? streakFor(days, today);
  const stats = [
    ["This week", formatDuration(total(sessions.filter((s) => s.practiced_on >= weekStart)))],
    ["All time", formatDuration(total(sessions))],
    ["Best streak", plural(streak.longest, "day")],
    ["Sessions", String(sessions.length)],
  ];

  return (
    <div>
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-primary/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-content items-center justify-between px-8">
          <Logo />
          <div className="flex items-center gap-3">
            <button type="button" className="btn btn-primary" onClick={() => props.onLog()}>
              <Plus className="size-4" strokeWidth={3} aria-hidden /> Log session
            </button>
            <AccountMenu name={name} guest={props.guest} onSignOut={props.onSignOut} />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-content flex-col gap-5 px-8 py-8">
        <div>
          <h1 className="text-2xl font-bold">Hello, <span data-mask={name ? undefined : "text"}>{name.split(" ")[0] || "there"}</span></h1>
          <p className="text-text-secondary">{headline}</p>
        </div>

        <section aria-label="Streak" className="card grid grid-cols-[12rem_16rem] items-center justify-between gap-x-10 gap-y-5 xl:grid-cols-[12rem_16rem_32rem] xl:gap-x-8 bg-linear-to-r from-streak/15 to-transparent to-40% px-6 py-5">
          <div>
            <p className="text-sm font-semibold text-text-secondary">Current streak</p>
            <StreakCount streak={streak} size="text-5xl" />
          </div>
          <div>
            <WeekDots days={days} weekStart={weekStart} today={today} />
          </div>
          <dl className="col-span-2 grid grid-cols-4 gap-4 xl:col-span-1">
            {stats.map(([term, value]) => (
              <div key={term}>
                <dt className="text-xs text-text-secondary">{term}</dt>
                <dd className="font-heading text-xl font-bold whitespace-nowrap tabular-nums"><span data-mask="text">{value}</span></dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-label="Practice calendar" className="card px-6 py-5">
          <Heatmap skills={skills} sessions={sessions} today={today} />
        </section>

        <div className="mt-2 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section aria-labelledby="skills-title" className="flex flex-col gap-3">
            <div className="flex min-h-11 items-center justify-between">
              <h2 id="skills-title" className="text-xl font-bold">Skills</h2>
              <button type="button" className="btn btn-quiet" onClick={props.onAddSkill}>
                <Plus className="size-4" aria-hidden /> Add skill
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-4">
              {skills.map((skill) => (
                <SkillCard key={skill.id} skill={skill} sessions={sessions} weekStart={weekStart} today={today} onEdit={() => props.onEditSkill(skill)} onLog={() => props.onLog(skill.id)} />
              ))}
            </ul>
          </section>

          <section aria-labelledby="history-title" className="flex flex-col gap-3">
            <h2 id="history-title" className="flex min-h-11 items-center text-xl font-bold">Recent sessions</h2>
            {sessions.length === 0 ? (
              <p className="card p-6 text-center text-text-secondary">No sessions yet. Practice a little, then log it here.</p>
            ) : (
              <SessionList sessions={sessions.slice(0, shown)} skills={skills} today={today} onOpen={props.onOpenSession} />
            )}
            {sessions.length > shown && (
              <button type="button" className="btn btn-quiet self-center" onClick={() => setShown(shown + 20)}>Show more</button>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
