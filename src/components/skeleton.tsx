"use client";

import type { Session, Skill } from "@/lib/data";
import { addDays } from "@/lib/dates";
import type { Visitor } from "@/lib/visitor";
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
 * The real layout with stand-in data, masked by CSS. CSS also picks between phone
 * and desktop, so that is right even on a first visit.
 */
export function DashboardSkeleton({ visitor, skillPage, guest }: { visitor: Visitor; skillPage: boolean; guest?: boolean }) {
  const { shape, today, tab } = visitor;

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
    suggestion: shape.suggestion ? { skill: skills[0], reason: "Last practiced yesterday" } : null,
    coach: {
      week: shape.coach.week ? "You're 1h 20m ahead of this point last week. One skill has been waiting since Tuesday." : "",
      nudge: shape.coach.nudge ? "Practice this skill today and 5 days in a row will be your new record." : "",
      patterns: opened.pattern ? { [skills[0].id]: "You practice about every 3 days, without long breaks. Try giving your next session one clear goal." } : {},
      questions: {},
      milestones: {},
      status: "app",
    },
    tab,
    onTab: noop,
    onAddSkill: noop,
    onEditSkill: noop,
    onSetGoal: noop,
    onLog: noop,
    onOpenSkill: noop,
    onStartTimer: noop,
    onOpenSession: noop,
    onShare: shape.sessions > 0 ? noop : undefined,
    onDisplay: noop,
    onExport: noop,
    onSignOut: noop,
  };

  return (
    <>
      <p className="sr-only" role="status">Loading your practice…</p>
      <div className="skeleton" inert aria-hidden>
        {skillPage ? (
          <SkillPage
            {...view}
            skill={{ ...skills[0], goal_type: opened.goal, goal_hours: opened.goal && 5 }}
            sessions={Array.from({ length: opened.sessions }, (_, i) =>
              placeholderSession(i, skills[0].id, longAgo, opened.notes ? undefined : null),
            )}
          />
        ) : (
          <>
            <div className="hidden md:block">
              <DesktopDashboard {...view} />
            </div>
            <div className="md:hidden">
              <MobileDashboard {...view} />
            </div>
          </>
        )}
      </div>
    </>
  );
}
