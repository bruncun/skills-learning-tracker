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
const log = (before: Session[], added = session(0), skill = piano) => cheerFor(added, [skill, chess], before, TODAY);

describe("what is celebrated after logging", () => {
  it("starts a streak", () => {
    expect(log([])).toMatchObject({ title: "Nice work! 30m of Piano logged.", kind: "streak", notes: ["That's day one of your streak."] });
    expect(log([session(9)]).notes).toEqual(["That's day one of a new streak."]);
  });

  it("extends a streak, and makes more of a milestone", () => {
    expect(log(run(1, 4))).toMatchObject({ kind: "streak", big: false, notes: ["5 days in a row."] });
    expect(log(run(1, 6))).toMatchObject({ big: true, notes: ["7 days in a row, your longest streak yet."] });
    expect(log([...run(1, 6), ...run(20, 40)]).notes).toEqual(["7 days in a row."]);
  });

  it("counts a forgotten day that joins two runs", () => {
    expect(log([...run(0, 1), ...run(3, 5)], session(2)).notes).toEqual(["6 days in a row."]);
  });

  it("falls back to the skill's own streak on a day already practiced", () => {
    expect(log([session(0, "chess"), ...run(1, 2)]).notes).toEqual(["3 days in a row for Piano."]);
  });

  it("stays plain when nothing changed", () => {
    expect(log(run(0, 3))).toEqual({ title: "Nice work! 30m of Piano logged.", kind: "plain", notes: [] });
    expect(log(run(0, 3), session(50)).kind).toBe("plain");
  });

  it("celebrates passing a number of hours, once", () => {
    const hours = [session(0, "piano", 49.5 * 60)];
    expect(log(hours)).toMatchObject({ kind: "goal", big: true, notes: ["You've now logged 50 hours of Piano, over 2 sessions."] });
    expect(log([...hours, session(0)]).notes).toEqual([]);
  });

  it("celebrates a goal once, when it is reached", () => {
    const weekly: Skill = { ...piano, goal_type: "weekly", goal_hours: 1 };
    const half = [session(0)];
    expect(log(half, session(0), weekly)).toMatchObject({ kind: "goal", big: true, notes: ["That's your 1h of Piano for this week."] });
    expect(log([...half, session(1)], session(0), weekly).kind).toBe("plain");
    expect(log(half, session(0), { ...weekly, goal_type: "total" }).notes).toEqual(["That's all 1h of your Piano goal."]);
  });
});
