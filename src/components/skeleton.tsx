"use client";

import { useSyncExternalStore } from "react";
import type { Session, Skill } from "@/lib/data";
import type { Streak } from "@/lib/streaks";
import { addDays, toDay, weekday, UNKNOWN_DAY } from "@/lib/dates";
import { DesktopDashboard } from "./desktop-dashboard";
import { MobileDashboard } from "./mobile-dashboard";
import { SkillPage } from "./skill-page";
import type { ViewProps } from "./views";

// What was on screen last time, so the placeholder has the same shape.
const KEY = "skilltrack:shape";

export type Shape = {
  name: string;
  headline: string;
  skills: number;
  sessions: number;
  /** sessions logged today, which the phone's history tab lists */
  todays: number;
  /** which skills show a streak line, in order */
  streaks: boolean[];
  /** the overall streak */
  streak: Streak;
  opened?: Opened;
};
/** The skill page seen last. */
type Opened = { goal: Skill["goal_type"]; sessions: number; notes: boolean };
const FIRST_VISIT: Shape = { name: "", headline: "You've already practiced today.", skills: 2, sessions: 4, todays: 0, streaks: [], streak: { current: 1, longest: 1, status: "active" } };

export function rememberShape(shape: Shape) {
  try {
    const { opened } = JSON.parse(readShape() || "{}");
    localStorage.setItem(KEY, JSON.stringify({ opened, ...shape, sessions: Math.min(shape.sessions, 7) }));
  } catch {
    // storage can be unavailable; the placeholder then uses its default shape
  }
}

export function rememberOpened(skill: Skill, own: Session[]) {
  const opened: Opened = { goal: skill.goal_type, sessions: Math.min(own.length, 11), notes: own.slice(0, 10).some((s) => s.notes) };
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(readShape() || "{}"), opened }));
  } catch {}
}

export function forgetShape() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

function readShape() {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function parseShape(text: string): Shape {
  try {
    return { ...FIRST_VISIT, ...JSON.parse(text) };
  } catch {
    return FIRST_VISIT;
  }
}

const never = () => () => {};
const noop = () => {};

/**
 * The real phone and desktop layouts with stand-in data, masked by CSS. CSS also
 * picks the layout, so it is right from the first paint.
 */
export function DashboardSkeleton({ shape: known, guest }: { shape?: Shape; guest?: boolean }) {
  const remembered = useSyncExternalStore(never, readShape, () => "");
  const shape = known ?? parseShape(remembered);
  // the server has no local date; a fixed one keeps the first client render identical
  const today = useSyncExternalStore(never, () => toDay(new Date()), () => UNKNOWN_DAY);

  const skills: Skill[] = Array.from({ length: Math.max(1, shape.skills) }, (_, i) => ({
    id: `placeholder-${i}`,
    name: "Placeholder",
    color: "#808080",
    goal_type: "weekly",
    goal_hours: 5,
    created_at: "",
  }));
  // today's sessions fill the history list; a streaking skill needs a recent one
  const streaking = skills.filter((_, i) => shape.streaks[i]);
  const recent = [
    ...Array.from({ length: shape.todays }, (_, i) => ({ skill: streaking[i % streaking.length] ?? skills[0], day: today })),
    ...streaking.slice(shape.todays).map((skill) => ({ skill, day: addDays(today, -1) })),
  ];
  const sessions: Session[] = Array.from({ length: Math.max(shape.sessions, recent.length) }, (_, i) => ({
    id: `placeholder-${i}`,
    skill_id: recent[i]?.skill.id ?? skills[0].id,
    duration_minutes: 45,
    practiced_on: recent[i]?.day ?? addDays(today, -400),
    notes: "Placeholder notes",
    created_at: "",
  }));
  const opened = shape.opened ?? { goal: "weekly", sessions: 4, notes: true };
  const view: ViewProps = {
    name: shape.name,
    guest,
    skills,
    sessions,
    today,
    weekStart: addDays(today, -((weekday(today) + 6) % 7)),
    headline: shape.headline,
    knownStreak: shape.streak,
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
      <div className="skeleton" inert aria-hidden>
        <div className="skeleton-dashboard hidden md:block">
          <DesktopDashboard {...view} />
        </div>
        <div className="skeleton-dashboard md:hidden">
          {(["today", "skills", "history"] as const).map((tab) => (
            <div key={tab} data-panel={tab}>
              {/* keyed by date so the calendar restarts on the real month once it is known */}
              <MobileDashboard key={today} {...view} only={tab} />
            </div>
          ))}
        </div>
        <div className="skeleton-skill">
          <SkillPage
            {...view}
            skill={{ ...skills[0], goal_type: opened.goal, goal_hours: opened.goal && 5 }}
            sessions={Array.from({ length: opened.sessions }, (_, i) => ({
              id: `placeholder-${i}`,
              skill_id: skills[0].id,
              duration_minutes: 45,
              practiced_on: addDays(today, -400),
              notes: opened.notes ? "Placeholder notes" : null,
              created_at: "",
            }))}
          />
        </div>
      </div>
    </>
  );
}
