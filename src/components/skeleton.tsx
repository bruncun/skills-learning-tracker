"use client";

import { useSyncExternalStore } from "react";
import type { Session, Skill } from "@/lib/data";
import { addDays, toDay, UNKNOWN_DAY } from "@/lib/dates";
import { FIRST_VISIT, type Shape } from "@/lib/shape";
import { neverChanges } from "@/lib/use-media";
import { DesktopDashboard } from "./desktop-dashboard";
import { MobileDashboard } from "./mobile-dashboard";
import { SkillPage } from "./skill-page";
import type { ViewProps } from "./views";

const noop = () => {};
const placeholderSession = (i: number, skill_id: string, practiced_on: string, notes: string | null = "Placeholder notes"): Session => ({
  id: `placeholder-${i}`,
  skill_id,
  duration_minutes: 45,
  practiced_on,
  notes,
  created_at: "",
});

/**
 * The real phone and desktop layouts with stand-in data, masked by CSS. CSS also
 * picks the layout, so it is right from the first paint.
 */
export function DashboardSkeleton({ shape = FIRST_VISIT, today: onServer = UNKNOWN_DAY, guest }: { shape?: Shape; today?: string; guest?: boolean }) {
  const today = useSyncExternalStore(neverChanges, () => toDay(new Date()), () => onServer);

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
  const longAgo = addDays(today, -400);
  const sessions = Array.from({ length: Math.max(shape.sessions, recent.length) }, (_, i) =>
    placeholderSession(i, recent[i]?.skill.id ?? skills[0].id, recent[i]?.day ?? longAgo),
  );
  const { opened } = shape;
  const view: ViewProps = {
    name: shape.name,
    guest,
    skills,
    sessions,
    today,
    headline: shape.headline,
    streak: shape.streak,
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
            sessions={Array.from({ length: opened.sessions }, (_, i) =>
              placeholderSession(i, skills[0].id, longAgo, opened.notes ? undefined : null),
            )}
          />
        </div>
      </div>
    </>
  );
}
