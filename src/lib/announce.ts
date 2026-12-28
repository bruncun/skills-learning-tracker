import type { Session, Skill } from "./data";
import { plural } from "./format";
import { elapsed, type Timer } from "./timer";

export type Snapshot = { timer: Timer | null; skills: Skill[]; sessions: Session[]; streak: number };

/** What a screen reader should hear about a change that is otherwise only seen. Logging a session has its own message. */
export function changeInWords(before: Snapshot, after: Snapshot, now = Date.now()): string {
  const said: string[] = [];
  if (after.skills.length > before.skills.length) said.push(`${after.skills.find((s) => !before.skills.some((b) => b.id === s.id))?.name} added.`);
  if (after.skills.length < before.skills.length) said.push(`${before.skills.find((s) => !after.skills.some((a) => a.id === s.id))?.name} deleted.`);
  else if (after.sessions.length < before.sessions.length) said.push("Session deleted.");
  if (said.length && after.streak !== before.streak) said.push(`Your streak is now ${plural(after.streak, "day")}.`);

  const [was, is] = [before.timer, after.timer];
  const name = (timer: Timer) => after.skills.find((s) => s.id === timer.skillId)?.name ?? "Practice";
  const time = (timer: Timer) => {
    const minutes = Math.floor(elapsed(timer, now) / 60000);
    return minutes ? plural(minutes, "minute") : "under a minute";
  };
  // one found already running on a reload didn't start just now
  if (is && !was && is.since !== null && elapsed(is, now) < 2000) said.push(`${name(is)} timer started.`);
  if (is && was && is.since === null && was.since !== null) said.push(`${name(is)} timer paused at ${time(is)}.`);
  if (is && was && is.since !== null && was.since === null) said.push(`${name(is)} timer running again, from ${time(is)}.`);
  if (was && !is && after.sessions.length <= before.sessions.length && after.skills.length >= before.skills.length) said.push("Timer stopped.");
  return said.join(" ");
}
