import type { Session, SessionInput, Skill } from "./data";
import { formatDuration } from "./duration";
import { plural } from "./format";
import { paceFor } from "./progress";
import { milestoneBetween, total } from "./stats";
import { streakFor } from "./streaks";

/** What to say once a session is logged. `notes` are the things worth celebrating, if any. */
export type Cheer = { title: string; notes: string[]; kind: "plain" | "streak" | "goal"; big?: boolean; /** To think about, when no note was written. */ question?: string };

/** Streak lengths that get a bigger celebration. */
export const isMilestone = (days: number) => [7, 14, 30].includes(days) || (days > 0 && (days % 50 === 0 || days % 365 === 0));

const inARow = (days: number) => `${days} days in a row`;

/** Compares the practice before and after a new session. */
export function cheerFor(input: SessionInput, skills: Skill[], before: Session[], today: string): Cheer {
  const skill = skills.find((s) => s.id === input.skill_id);
  const title = `Nice work! ${formatDuration(input.duration_minutes)} of ${skill?.name} logged.`;
  const after = [...before, { ...input, id: "new", created_at: "" }];
  const own = (sessions: Session[]) => sessions.filter((s) => s.skill_id === input.skill_id);
  const notes: string[] = [];

  const reached = (sessions: Session[]) => (skill && paceFor(skill, own(sessions), today)?.status) === "reached";
  const goal = skill && reached(after) && !reached(before);
  if (goal) {
    notes.push(skill.goal_type === "weekly" ? `That's your ${skill.goal_hours}h of ${skill.name} for this week.` : `That's all ${skill.goal_hours}h of your ${skill.name} goal.`);
  }

  const hours = milestoneBetween(total(own(before)), total(own(after)));
  if (hours) notes.push(`You've now logged ${hours} hours of ${skill?.name}, over ${plural(own(after).length, "session")}.`);

  const streak = streakFor(after, today);
  const grew = streak.current > streakFor(before, today).current;
  const ownStreak = streakFor(own(after), today).current;
  if (grew) {
    if (streak.current > 1) notes.push(`${inARow(streak.current)}${isMilestone(streak.current) && streak.longest === streak.current ? ", your longest streak yet" : ""}.`);
    else notes.push(before.length === 0 ? "That's day one of your streak." : "That's day one of a new streak.");
  } else if (skill && ownStreak > 1 && ownStreak > streakFor(own(before), today).current) {
    notes.push(`${inARow(ownStreak)} for ${skill.name}.`);
  }

  if (notes.length === 0) return { title, notes, kind: "plain" };
  return { title, notes, kind: goal || hours ? "goal" : "streak", big: goal || Boolean(hours) || (grew && isMilestone(streak.current)) };
}
