import type { Session, SessionInput, Skill } from "./data";
import { formatDuration } from "./duration";
import { milestoneBetween, total } from "./stats";
import { streakFor } from "./streaks";

/** The message after a change. */
export type Cheer = {
  title: string;
  /** when a session made a streak longer */
  streak?: string;
  /** when it reached a number of hours */
  milestone?: string;
  /** to think about after the session */
  question?: string;
};

/** Compares the practice before and after a new session. */
export function cheerFor(input: SessionInput, skills: Skill[], before: Session[], today: string): Cheer {
  const skill = skills.find((s) => s.id === input.skill_id)?.name;
  const cheer: Cheer = { title: `Nice work! ${formatDuration(input.duration_minutes)} of ${skill} logged.` };
  const after = [...before, { ...input, id: "new", created_at: "" }];
  const own = (sessions: Session[]) => sessions.filter((s) => s.skill_id === input.skill_id);
  /** The new length, if it grew. */
  const grown = (from: Session[], to: Session[]) => {
    const days = streakFor(to, today).current;
    return days > streakFor(from, today).current ? days : 0;
  };

  const hours = milestoneBetween(total(own(before)), total(own(after)));
  if (hours) cheer.milestone = `You've now logged ${hours} hours of ${skill}.`;

  const overall = grown(before, after);
  if (overall) return { ...cheer, streak: overall === 1 ? "That's day one of your streak." : `${overall} days in a row.` };
  const forSkill = grown(own(before), own(after));
  return forSkill > 1 ? { ...cheer, streak: `${forSkill} days in a row for ${skill}.` } : cheer;
}
