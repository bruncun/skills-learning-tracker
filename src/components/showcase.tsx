import { Flame } from "lucide-react";
import { addDays, daysFrom } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { weekdayLetter } from "@/lib/format";
import { sampleData } from "@/lib/sample";
import { LEVELS, level, ofSkill, onDay, total } from "@/lib/stats";
import { streakFor } from "@/lib/streaks";
import { goalFor, GoalRing, SessionList, StreakCount } from "./parts";

// The demo's own data on a fixed Sunday, so the server and the browser draw the same thing.
const TODAY = "2026-12-27";
const WEEKS = 18;
const { skills, sessions } = sampleData(TODAY);
const goals = ["skill-1", "skill-6", "skill-4"].map((id) => {
  const skill = skills.find((s) => s.id === id)!;
  return { skill, goal: goalFor(skill, ofSkill(sessions, id), TODAY)! };
});

function Tile({ title, text, className, children }: { title: string; text: string; className: string; children: React.ReactNode }) {
  return (
    <li className={`card flex min-w-0 flex-col gap-6 p-5 md:p-6 ${className}`}>
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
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
      <Tile title="Keep a streak going" text="Even ten minutes counts." className="tinted [--tint:var(--color-streak)] md:col-span-5">
        <div className="mx-auto flex max-w-xs flex-col items-center gap-5">
          <StreakCount streak={streakFor(sessions, TODAY)} size="text-7xl" />
          <div className="grid w-full grid-cols-7 gap-1.5 text-center text-xs text-text-secondary">
            {daysFrom(addDays(TODAY, -6), 7).map((day) => (
              <div key={day} className="flex flex-col items-center gap-1">
                {weekdayLetter(day)}
                <span className="flex aspect-square w-full max-w-9 items-center justify-center rounded-full bg-streak text-bg-primary"><Flame className="size-3.5 fill-current" /></span>
              </div>
            ))}
          </div>
        </div>
      </Tile>

      <Tile title="See the days add up" text="Busy days stand out." className="md:col-span-7">
        <div className="grid grid-flow-col grid-cols-[repeat(18,minmax(0,1fr))] grid-rows-[repeat(7,auto)] gap-1 md:gap-1.5">
          {daysFrom(addDays(TODAY, 1 - WEEKS * 7), WEEKS * 7).map((day) => (
            <span key={day} className={`aspect-square rounded-sm md:rounded-[5px] ${LEVELS[level(total(onDay(sessions, day)))]}`} />
          ))}
        </div>
      </Tile>

      <Tile title="Set a goal, or don't" text="Weekly, total or none at all." className="md:col-span-7">
        <div className="grid grid-cols-3 gap-1 text-center whitespace-nowrap sm:gap-3">
          {goals.map(({ skill, goal }) => (
            <div key={skill.id} className="flex min-w-0 flex-col items-center gap-3">
              <GoalRing goal={goal} color={skill.color} label="" />
              <div className="min-w-0">
                <p className="font-semibold">{skill.name}</p>
                <p className="text-xs text-text-secondary sm:text-sm">{formatDuration(goal.done)} of {skill.goal_hours}h</p>
              </div>
            </div>
          ))}
        </div>
      </Tile>

      <Tile title="Log it and move on" text="Add a note if you like." className="md:col-span-5">
        <SessionList sessions={sessions.slice(0, 2)} skills={skills} today={TODAY} className="-mx-2" />
      </Tile>
    </ul>
  );
}
