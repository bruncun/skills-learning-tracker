"use client";

import { useSyncExternalStore } from "react";
import type { Session, Skill } from "@/lib/data";
import { addDays, toDay, weekday } from "@/lib/dates";
import { DesktopDashboard } from "./desktop-dashboard";
import { MobileDashboard } from "./mobile-dashboard";
import type { ViewProps } from "./views";

// What was on screen last time, so the placeholder has the same shape.
const KEY = "skilltrack:shape";

export type Shape = { name: string; headline: string; skills: number; sessions: number };
const FIRST_VISIT: Shape = { name: "", headline: "You've practiced today. Keep it going.", skills: 2, sessions: 4 };

export function rememberShape(shape: Shape) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...shape, sessions: Math.min(shape.sessions, 7) }));
  } catch {
    // storage can be unavailable; the placeholder then uses its default shape
  }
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
  const today = useSyncExternalStore(never, () => toDay(new Date()), () => "2000-01-02");

  const skills: Skill[] = Array.from({ length: Math.max(1, shape.skills) }, (_, i) => ({
    id: `placeholder-${i}`,
    name: "Placeholder",
    color: "#808080",
    goal_type: "weekly",
    goal_hours: 5,
    created_at: "",
  }));
  const sessions: Session[] = Array.from({ length: shape.sessions }, (_, i) => ({
    id: `placeholder-${i}`,
    skill_id: skills[0].id,
    duration_minutes: 45,
    practiced_on: addDays(today, -400),
    notes: "Placeholder notes",
    created_at: "",
  }));
  const view: ViewProps = {
    name: shape.name,
    guest,
    skills,
    sessions,
    today,
    weekStart: addDays(today, -((weekday(today) + 6) % 7)),
    headline: shape.headline,
    onAddSkill: noop,
    onEditSkill: noop,
    onLog: noop,
    onOpenSession: noop,
    onSignOut: noop,
  };

  return (
    <>
      <p className="sr-only" role="status">Loading your practice…</p>
      <div className="skeleton" inert aria-hidden>
        <div className="hidden md:block">
          <DesktopDashboard {...view} />
        </div>
        <div className="md:hidden">
          <MobileDashboard {...view} />
        </div>
      </div>
    </>
  );
}
