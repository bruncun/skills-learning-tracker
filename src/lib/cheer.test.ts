import { describe, expect, it } from "vitest";
import { cheerFor } from "./cheer";
import type { Session, Skill } from "./data";
import { addDays } from "./dates";

const TODAY = "2026-12-27"; // a Sunday
const piano: Skill = { id: "piano", name: "Piano", color: "#059669", goal_type: null, goal_hours: null, created_at: "" };
const chess: Skill = { ...piano, id: "chess", name: "Chess" };
const session = (daysAgo: number, skill_id = "piano", duration_minutes = 30): Session => ({
  id: `${skill_id}-${daysAgo}`,
  skill_id,
  duration_minutes,
  practiced_on: addDays(TODAY, -daysAgo),
  notes: null,
  created_at: "",
});
const run = (from: number, to: number, skill?: string) => Array.from({ length: to - from + 1 }, (_, i) => session(from + i, skill));
const log = (before: Session[], added = session(0)) => cheerFor(added, [piano, chess], before, TODAY);

describe("the message after logging", () => {
  it("starts a streak", () => {
    expect(log([])).toEqual({ title: "Nice work! 30m of Piano logged.", streak: "That's day one of your streak." });
  });

  it("extends a streak", () => {
    expect(log(run(1, 4)).streak).toBe("5 days in a row.");
  });

  it("counts a forgotten day that joins two runs", () => {
    expect(log([...run(0, 1), ...run(3, 5)], session(2)).streak).toBe("6 days in a row.");
  });

  it("falls back to the skill's own streak on a day already practiced", () => {
    expect(log([session(0, "chess"), ...run(1, 2)]).streak).toBe("3 days in a row for Piano.");
  });

  it("recognizes passing a number of hours, once", () => {
    const hours = [session(0, "piano", 49.5 * 60)];
    expect(log(hours).milestone).toBe("You've now logged 50 hours of Piano. That's 2 sessions since December 2026.");
    expect(cheerFor(session(0), [piano], hours, TODAY, "Mostly on weekends.").milestone).toBe("You've now logged 50 hours of Piano. Mostly on weekends.");
    expect(log([...hours, session(0)]).milestone).toBeUndefined();
  });

  it("stays plain when no streak grew", () => {
    expect(log(run(0, 3))).toEqual({ title: "Nice work! 30m of Piano logged." });
    expect(log(run(0, 3), session(50)).streak).toBeUndefined();
  });
});
