"use client";

import { useSyncExternalStore } from "react";
import { SHAPE_KEY } from "@/lib/before-paint";
import type { Session, Skill } from "@/lib/data";
import { addDays, toDay, UNKNOWN_DAY } from "@/lib/dates";
import { readStored, store } from "@/lib/storage";
import { neverChanges } from "@/lib/use-media";
import { DesktopDashboard } from "./desktop-dashboard";
import { MobileDashboard } from "./mobile-dashboard";
import { SkillPage } from "./skill-page";
import type { ViewProps } from "./views";

// How many rows were on screen last time, so the placeholder has the same shape.
// It is part of the static page, so a script and CSS leave the extra rows out (before-paint.ts).
type Shape = {
  skills: number;
  sessions: number;
  /** sessions logged today, which the phone's history tab lists */
  todays: number;
  /** sessions on the skill page seen last */
  own?: number;
};
const MOST: Shape = { skills: 12, sessions: 7, todays: 7, own: 11 };

export function rememberShape(shape: Partial<Shape>) {
  let known = {};
  try {
    known = JSON.parse(readStored("local", SHAPE_KEY) ?? "{}");
  } catch {}
  store("local", SHAPE_KEY, JSON.stringify({ ...known, ...shape }));
}
export const forgetShape = () => store("local", SHAPE_KEY, null);

const noop = () => {};
const placeholderSession = (i: number, skill_id: string, practiced_on: string, duration_minutes: number): Session => ({
  id: `placeholder-${i}`,
  skill_id,
  duration_minutes,
  practiced_on,
  notes: "Placeholder notes",
  created_at: "",
});

/**
 * The real phone and desktop layouts with stand-in data, masked by CSS. CSS also
 * picks the layout, so it is right from the first paint.
 */
export function DashboardSkeleton({ name = "", shape, guest, builtOn = UNKNOWN_DAY }: {
  name?: string;
  shape?: Shape;
  guest?: boolean;
  /** the server's idea of today, for the month names; the browser corrects it */
  builtOn?: string;
}) {
  const { skills: skillRows, sessions: rows, todays, own = 1 } = shape ?? MOST;
  const today = useSyncExternalStore(neverChanges, () => toDay(new Date()), () => builtOn);
  const skills: Skill[] = Array.from({ length: skillRows }, (_, i) => ({
    id: `placeholder-${i}`,
    name: "Placeholder",
    color: "#808080",
    goal_type: "weekly",
    goal_hours: 5,
    created_at: "",
  }));
  // the charts and calendar start empty: these are too old for them, or have no minutes
  const longAgo = addDays(today, -400);
  const sessions = (count: number, day = longAgo, minutes = 45) => Array.from({ length: count }, (_, i) => placeholderSession(i, skills[i % skillRows].id, day, minutes));
  const view: ViewProps = {
    name,
    guest,
    skills,
    sessions: sessions(rows),
    today,
    headline: <span data-mask={guest ? undefined : "text"}>You&apos;ve already practiced today.</span>,
    streak: { current: 8, longest: 8, status: "active" },
    onAddSkill: noop,
    onEditSkill: noop,
    onLog: noop,
    onOpenSkill: noop,
    onStartTimer: noop,
    onOpenSession: noop,
    onSignOut: noop,
  };

  return (
    <>
      <p className="sr-only" role="status">Loading your practice…</p>
      <div className="skeleton" data-trim={shape ? undefined : ""} inert aria-hidden>
        <div className="skeleton-dashboard hidden md:block">
          <DesktopDashboard {...view} />
        </div>
        <div className="skeleton-dashboard md:hidden">
          {(["today", "skills", "history"] as const).map((tab) => (
            <div key={tab} data-panel={tab}>
              {/* keyed by date so the calendar restarts on the real month once it is known */}
              <MobileDashboard key={today} {...view} sessions={tab === "history" ? sessions(todays, today, 0) : view.sessions} only={tab} />
            </div>
          ))}
        </div>
        <div className="skeleton-skill">
          <SkillPage
            {...view}
            skill={skills[0]}
            sessions={sessions(own).map((session) => ({ ...session, skill_id: skills[0].id }))}
          />
        </div>
      </div>
    </>
  );
}
