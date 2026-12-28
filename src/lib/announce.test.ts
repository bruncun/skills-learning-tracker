import { describe, expect, it } from "vitest";
import { changeInWords, type Snapshot } from "./announce";
import type { Session, Skill } from "./data";

const guitar: Skill = { id: "g", name: "Guitar", color: "#000", goal_type: null, goal_hours: null, created_at: "" };
const session: Session = { id: "1", skill_id: "g", duration_minutes: 30, practiced_on: "2026-12-28", notes: null, created_at: "" };
const now = 10_000_000;
const start: Snapshot = { timer: null, skills: [guitar], sessions: [session], streak: 3 };
const running = { skillId: "g", day: "2026-12-28", banked: 0, since: now };
const paused = { ...running, banked: 12 * 60_000, since: null };

describe("changes in words", () => {
  it.each<[string, Partial<Snapshot>, Partial<Snapshot>, string]>([
    ["a timer starting", {}, { timer: running }, "Guitar timer started."],
    ["a timer found running after a reload", {}, { timer: { ...running, since: now - 60_000 } }, ""],
    ["a pause", { timer: running }, { timer: paused }, "Guitar timer paused at 12 minutes."],
    ["carrying on", { timer: paused }, { timer: { ...paused, since: now } }, "Guitar timer running again, from 12 minutes."],
    ["a discarded timer", { timer: paused }, {}, "Timer stopped."],
    ["a finished timer, which has its own message", { timer: paused }, { sessions: [session, { ...session, id: "2" }] }, ""],
    ["a deleted session", {}, { sessions: [], streak: 0 }, "Session deleted. Your streak is now 0 days."],
    ["a new skill", { skills: [] }, {}, "Guitar added."],
    ["nothing", {}, {}, ""],
  ])("says %s", (_, before, after, words) => {
    expect(changeInWords({ ...start, ...before }, { ...start, ...after }, now)).toBe(words);
  });
});
