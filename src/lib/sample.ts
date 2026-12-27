import sample from "../../data/sample-skills.json";
import type { Session, Skill } from "./data";
import { addDays } from "./dates";

const LAST_DAY = "2026-03-19"; // the newest practice day in the file
const STREAK_DAYS = 8; // the run that ends on LAST_DAY

// The file's colors, matched to the ones the skill form offers.
const COLORS: Record<string, string> = {
  "#8B5CF6": "#7C3AED",
  "#3178C6": "#2563EB",
  "#EF4444": "#DC2626",
  "#F97316": "#D97706",
  "#EC4899": "#DB2777",
};

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/**
 * The challenge's 6 skills and 47 sessions, ending on the given day. The final
 * streak keeps its exact days. The file covers one month and the demo should show
 * about four, so earlier days are spread out, more the older they are: the
 * calendar then reads as a habit building up.
 */
export function sampleData(today: string): { skills: Skill[]; sessions: Session[] } {
  return {
    skills: sample.skills.map((skill) => ({
      id: skill.id,
      name: skill.name,
      color: COLORS[skill.color] ?? skill.color,
      goal_type: (skill.goal?.type as Skill["goal_type"]) ?? null,
      goal_hours: skill.goal?.targetHours ?? null,
      created_at: skill.createdAt,
    })),
    sessions: sample.sessions
      .map((session) => {
        const age = daysBetween(session.date, LAST_DAY);
        const before = Math.max(0, age - STREAK_DAYS);
        const shown = age + Math.round(0.23 * before ** 2);
        return {
          id: session.id,
          skill_id: session.skillId,
          duration_minutes: session.durationMinutes,
          practiced_on: addDays(today, -shown),
          notes: session.notes,
          created_at: session.createdAt,
        };
      })
      .sort((a, b) => b.practiced_on.localeCompare(a.practiced_on)),
  };
}
