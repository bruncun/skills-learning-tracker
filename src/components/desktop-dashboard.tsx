"use client";

import { Plus, Share } from "lucide-react";
import { useState } from "react";
import { thisWeek, total } from "@/lib/stats";
import { Heatmap } from "./heatmap";
import { CountUp } from "./motion";
import { NextUp } from "./next-up";
import { YourWeek } from "./your-week";
import { TopBar } from "./top-bar";
import { DayCount, FirstName, Main, ScrollTile, SessionList, Stat, StreakCount, WeekDots } from "./parts";
import { SkillCard } from "./skill-cards";
import { ShowMore } from "./ui";
import type { ViewProps } from "./views";

/**
 * A grid of tiles, each about as big as what it usually holds, so most of it fits on one screen.
 * Only the skills grow the page. Sessions take the height left next to them and scroll inside.
 */
export function DesktopDashboard(props: ViewProps) {
  const { name, skills, sessions, today, headline, streak } = props;
  const [shown, setShown] = useState(12);

  return (
    <div className="pt-3">
      <TopBar {...props} onStart={() => props.onStartTimer()} onLog={() => props.onLog()} />

      <Main className="@container mx-auto w-full max-w-wide px-4 py-4 lg:px-6">
        <div className="grid grid-cols-2 gap-4 @min-[60rem]:grid-cols-12 @min-[60rem]:grid-rows-[auto_auto_1fr]">
          <section aria-label="Streak" className="card relative col-span-2 flex flex-col justify-between gap-4 tinted px-5 py-4 [--tint:var(--color-streak)] @min-[60rem]:col-span-5 @min-[72rem]:col-span-4">
            <div className="pr-10">
              <h1 className="text-xl font-semibold">Hello, <FirstName name={name} /></h1>
              <p className="text-sm text-text-secondary">{headline}</p>
            </div>
            {props.onShare && (
              <button type="button" aria-label="Share your progress" className="btn btn-bare btn-sm btn-icon absolute top-2.5 right-2.5" onClick={props.onShare}>
                <Share className="size-4" />
              </button>
            )}
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <StreakCount streak={streak} size="text-5xl leading-none" />
              <div className="min-w-36 flex-1 @max-[60rem]:max-w-72"><WeekDots sessions={sessions} today={today} /></div>
            </div>
            <dl className="grid grid-cols-[1.2fr_1fr_1.1fr_1fr] gap-2">
              <Stat term="This week"><CountUp value={total(thisWeek(sessions, today))} as="duration" /></Stat>
              <Stat term="All time"><CountUp value={total(sessions)} as="duration" /></Stat>
              <Stat term="Best streak"><DayCount days={streak.longest} /></Stat>
              <Stat term="Sessions"><CountUp value={sessions.length} /></Stat>
            </dl>
          </section>

          <section aria-label="Practice calendar" className="card col-span-2 min-w-0 px-5 py-4 @min-[60rem]:col-span-7 @min-[72rem]:col-span-8">
            <Heatmap skills={skills} sessions={sessions} today={today} />
          </section>

          {/* takes the whole row until there is a week to write about */}
          <NextUp {...props} className={`px-5 py-4 ${props.coach.week ? "@min-[60rem]:col-span-3" : "col-span-2 @min-[60rem]:col-span-8"}`} />

          {/* as tall as the longest that AI may write (ROOM in summary.ts), so its words don't push the skills down */}
          <YourWeek {...props} className={`px-5 py-4 @min-[60rem]:col-span-5 ${props.guest ? "min-h-36" : "min-h-[15.75rem] @min-[60rem]:min-h-[14.25rem] @min-[72rem]:min-h-[11.5rem]"}`} />

          <section aria-labelledby="skills-title" className="col-span-2 flex flex-col gap-1.5 @min-[60rem]:col-span-8">
            <div className="flex min-h-9 items-center justify-between">
              <h2 id="skills-title" className="text-base font-semibold">Skills</h2>
              <button type="button" className="btn btn-quiet btn-sm" onClick={props.onAddSkill}>
                <Plus className="size-4" aria-hidden /> Add skill
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-3 @min-[72rem]:grid-cols-3">
              {skills.map((skill) => (
                <SkillCard key={skill.id} {...props} skill={skill} />
              ))}
            </ul>
          </section>

          <ScrollTile id="history-title" title="Recent sessions" className="col-span-2 @min-[60rem]:col-span-4 @min-[60rem]:col-start-9 @min-[60rem]:row-span-2 @min-[60rem]:row-start-2 @min-[60rem]:min-h-[26rem]">
            {sessions.length === 0 ? (
              <p className="m-auto p-6 text-center text-text-secondary">No sessions yet. Practice a little, then log it here.</p>
            ) : (
              <SessionList sessions={sessions.slice(0, shown)} skills={skills} today={today} onOpen={props.onOpenSession} className="" />
            )}
            {sessions.length > shown && <ShowMore className="mt-3" onClick={() => setShown(shown + 20)} />}
          </ScrollTile>
        </div>
      </Main>
    </div>
  );
}
