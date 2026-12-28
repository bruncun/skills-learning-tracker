"use client";

import { Plus, Share } from "lucide-react";
import { useState } from "react";
import { thisWeek, total } from "@/lib/stats";
import { Heatmap } from "./heatmap";
import { CountUp } from "./motion";
import { NextUp } from "./next-up";
import { YourWeek } from "./your-week";
import { TopBar } from "./top-bar";
import { DayCount, EmptyCard, FirstName, Main, SessionList, Stat, StreakCount, WeekDots } from "./parts";
import { SkillCard } from "./skill-cards";
import { ShowMore } from "./ui";
import type { ViewProps } from "./views";

export function DesktopDashboard(props: ViewProps) {
  const { name, skills, sessions, today, headline, streak } = props;
  const [shown, setShown] = useState(6);

  return (
    <div>
      <TopBar {...props} onStart={() => props.onStartTimer()} onLog={() => props.onLog()} />

      <Main className="@container mx-auto flex w-full max-w-content flex-col gap-5 px-8 py-8">
        <div className="flex items-end justify-between gap-6">
          <div>
            <h1 className="text-2xl font-bold">Hello, <FirstName name={name} /></h1>
            <p className="text-text-secondary">{headline}</p>
          </div>
          {props.onShare && (
            <button type="button" className="btn btn-quiet shrink-0" onClick={props.onShare}>
              <Share className="size-4" aria-hidden /> Share
            </button>
          )}
        </div>

        <section aria-label="Streak" className="card grid grid-cols-[12rem_minmax(0,16rem)] items-center justify-between gap-x-10 gap-y-5 @min-[67rem]:grid-cols-[12rem_16rem_32rem] @min-[67rem]:gap-x-8 bg-linear-to-r from-streak/15 to-transparent to-40% px-6 py-5">
          <div>
            <p className="text-sm font-semibold text-text-secondary">Current streak</p>
            <StreakCount streak={streak} size="text-5xl" />
          </div>
          <WeekDots sessions={sessions} today={today} />
          <dl className="col-span-2 grid grid-cols-4 gap-4 @min-[67rem]:col-span-1">
            <Stat term="This week"><CountUp value={total(thisWeek(sessions, today))} as="duration" /></Stat>
            <Stat term="All time"><CountUp value={total(sessions)} as="duration" /></Stat>
            <Stat term="Best streak"><DayCount days={streak.longest} /></Stat>
            <Stat term="Sessions"><CountUp value={sessions.length} /></Stat>
          </dl>
        </section>

        <NextUp {...props} className="px-6 py-4" />

        <YourWeek {...props} className="min-h-44 px-6 py-5" />

        <section aria-label="Practice calendar" className="card px-6 py-5">
          <Heatmap skills={skills} sessions={sessions} today={today} />
        </section>

        <div className="mt-2 grid grid-cols-1 items-start gap-5 @min-[60rem]:grid-cols-[minmax(0,1fr)_22rem]">
          <section aria-labelledby="skills-title" className="flex flex-col gap-3">
            <div className="flex min-h-11 items-center justify-between">
              <h2 id="skills-title" className="text-xl font-bold">Skills</h2>
              <button type="button" className="btn btn-quiet" onClick={props.onAddSkill}>
                <Plus className="size-4" aria-hidden /> Add skill
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-4">
              {skills.map((skill) => (
                <SkillCard key={skill.id} {...props} skill={skill} />
              ))}
            </ul>
          </section>

          <section aria-labelledby="history-title" className="flex flex-col gap-3">
            <h2 id="history-title" className="flex min-h-11 items-center text-xl font-bold">Recent sessions</h2>
            {sessions.length === 0 ? (
              <EmptyCard>No sessions yet. Practice a little, then log it here.</EmptyCard>
            ) : (
              <SessionList sessions={sessions.slice(0, shown)} skills={skills} today={today} onOpen={props.onOpenSession} />
            )}
            {sessions.length > shown && <ShowMore onClick={() => setShown(shown + 20)} />}
          </section>
        </div>
      </Main>
    </div>
  );
}
