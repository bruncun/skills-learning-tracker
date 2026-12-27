"use client";

import { addDays } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { sampleData } from "@/lib/sample";
import { LEVELS, level, total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { goalFor, SessionList, StreakCount, WeekDots } from "./parts";
import { ProgressRing } from "./ui";

// The demo's own data on a fixed Sunday, so the server and the browser draw the same thing.
const TODAY = "2026-12-27";
const WEEK_START = addDays(TODAY, -6);
const WEEKS = 18;
const { skills, sessions } = sampleData(TODAY);
const days = sessions.map((s) => s.practiced_on);
const goals = ["skill-1", "skill-6", "skill-4"].map((id) => {
  const skill = skills.find((s) => s.id === id)!;
  return { skill, goal: goalFor(skill, sessions.filter((s) => s.skill_id === id), WEEK_START)! };
});

function Tile({ title, text, className, children }: { title: string; text: string; className: string; children: React.ReactNode }) {
  return (
    <li className={`card flex min-w-0 flex-col gap-6 p-5 md:p-6 ${className}`}>
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="mt-1 text-text-secondary">{text}</p>
      </div>
      {/* pictures of the app, not controls */}
      <div inert aria-hidden className="my-auto">{children}</div>
    </li>
  );
}

/** The four features, each shown with the real pieces of the dashboard. */
export function Showcase() {
  return (
    <ul className="grid gap-4 md:grid-cols-12 md:gap-5">
      <Tile title="Keep your streak alive" text="One session a day does it." className="bg-linear-to-b from-streak/15 to-transparent to-70% md:col-span-5">
        <div className="mx-auto flex max-w-xs flex-col items-center gap-5">
          <StreakCount streak={streakFor(days, TODAY)} size="text-7xl" />
          <WeekDots days={days} weekStart={WEEK_START} today={TODAY} />
        </div>
      </Tile>

      <Tile title="Watch your year fill in" text="More practice, deeper color." className="md:col-span-7">
        <div className="grid grid-flow-col grid-cols-[repeat(18,minmax(0,1fr))] grid-rows-[repeat(7,auto)] gap-1 md:gap-1.5">
          {Array.from({ length: WEEKS * 7 }, (_, i) => {
            const day = addDays(TODAY, i - WEEKS * 7 + 1);
            const minutes = total(sessions.filter((s) => s.practiced_on === day));
            return <span key={day} className={`aspect-square rounded-[3px] md:rounded-[5px] ${LEVELS[level(minutes)]}`} />;
          })}
        </div>
      </Tile>

      <Tile title="Give every skill a goal" text="Weekly hours or a big total." className="md:col-span-7">
        <div className="grid grid-cols-3 gap-1 text-center whitespace-nowrap sm:gap-3">
          {goals.map(({ skill, goal }) => (
            <div key={skill.id} className="flex min-w-0 flex-col items-center gap-3">
              <ProgressRing value={goal.ratio} color={skill.color} label="">{Math.round(goal.ratio * 100)}%</ProgressRing>
              <div className="min-w-0">
                <p className="font-semibold">{skill.name}</p>
                <p className="text-xs text-text-secondary sm:text-sm">{formatDuration(goal.done)} of {skill.goal_hours}h</p>
              </div>
            </div>
          ))}
        </div>
      </Tile>

      <Tile title="Log it in seconds" text="Add a note on what clicked." className="md:col-span-5">
        <SessionList sessions={sessions.slice(0, 2)} skills={skills} today={TODAY} onOpen={() => {}} />
      </Tile>
    </ul>
  );
}
