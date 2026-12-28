import type { Session, SessionInput, Skill } from "./data";
import { formatDuration } from "./duration";
import { streakFor } from "./streaks";

/** The message after a change. `streak` is there when a session made a streak longer. */
export type Cheer = { title: string; streak?: string };

/** Compares the practice before and after a new session. */
export function cheerFor(input: SessionInput, skills: Skill[], before: Session[], today: string): Cheer {
  const skill = skills.find((s) => s.id === input.skill_id)?.name;
  const title = `Nice work! ${formatDuration(input.duration_minutes)} of ${skill} logged.`;
  const after = [...before, { ...input, id: "new", created_at: "" }];
  const own = (sessions: Session[]) => sessions.filter((s) => s.skill_id === input.skill_id);
  /** The new length, if it grew. */
  const grown = (from: Session[], to: Session[]) => {
    const days = streakFor(to, today).current;
    return days > streakFor(from, today).current ? days : 0;
  };

  const overall = grown(before, after);
  if (overall) return { title, streak: overall === 1 ? "That's day one of your streak." : `${overall} days in a row.` };
  const forSkill = grown(own(before), own(after));
  return forSkill > 1 ? { title, streak: `${forSkill} days in a row for ${skill}.` } : { title };
}
