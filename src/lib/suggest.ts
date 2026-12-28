import type { Session, Skill } from "./data";
import { daysBetween } from "./dates";
import { formatDuration } from "./duration";
import { paceFor } from "./progress";
import { newestFirst, thisWeek, total } from "./stats";
import { type Streak, streakFor } from "./streaks";

export type Suggestion = { skill: Skill; reason: string };

const RUSTY = 7; // days without a skill before it is worth a reminder

/** For a streak that ends without practice today. */
function nudge({ name }: Skill, { current, longest }: Streak) {
  if (current === longest) return `You're 1 session away from your longest ${name} streak ever.`;
  if (current + 1 === longest) return `You're 1 session away from matching your longest ${name} streak.`;
  return `15 minutes today keeps your ${current}-day streak alive.`;
}

/**
 * The skill to practice next, and why. Skills practiced today are left out; null when
 * that is all of them. What can still be lost today comes first: a streak, then this
 * week's goal. After that, whatever has waited longest.
 */
export function suggestNext(skills: Skill[], sessions: Session[], today: string): Suggestion | null {
  const waiting = skills.flatMap((skill) => {
    const own = sessions.filter((s) => s.skill_id === skill.id).sort(newestFirst);
    const idle = own.length ? daysBetween(own[0].practiced_on, today) : Infinity;
    if (idle <= 0) return [];

    const streak = streakFor(own, today);
    if (streak.current > 1) return [{ skill, group: 0, first: streak.current, reason: nudge(skill, streak) }];

    if (skill.goal_type === "weekly" && paceFor(skill, own, today)?.status === "behind") {
      const left = Math.ceil(skill.goal_hours! * 60 - total(thisWeek(own, today)));
      return [{ skill, group: 1, first: left, reason: `${formatDuration(left)} to go this week` }];
    }

    if (idle === Infinity) return [{ skill, group: 3, first: 0, reason: "Nothing logged yet" }];
    const reason = idle === 1 ? "Last practiced yesterday" : `Last practiced ${idle} days ago`;
    return [{ skill, group: idle >= RUSTY ? 2 : 4, first: idle, reason }];
  });
  waiting.sort((a, b) => a.group - b.group || b.first - a.first);
  return waiting[0] ? { skill: waiting[0].skill, reason: waiting[0].reason } : null;
}
