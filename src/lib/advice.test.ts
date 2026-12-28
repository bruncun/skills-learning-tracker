import { describe, expect, it } from "vitest";
import type { Session, Skill } from "./data";
import { addDays } from "./dates";
import { insightsFor, sessionsMissing } from "./insights";
import { suggestNext } from "./suggest";

const today = "2026-03-19"; // a Thursday
const skill = (id: string, weekly: number | null = null): Skill => ({ id, name: id, color: "#059669", goal_type: weekly ? "weekly" : null, goal_hours: weekly, created_at: "" });
const on = (skill_id: string, daysAgo: number, duration_minutes = 30): Session => ({ id: `${skill_id}-${daysAgo}`, skill_id, duration_minutes, practiced_on: addDays(today, -daysAgo), notes: null, created_at: "" });

describe("suggestNext", () => {
  const next = (skills: Skill[], sessions: Session[]) => {
    const found = suggestNext(skills, sessions, today);
    return found && [found.skill.id, found.reason];
  };
  const streak = [on("streak", 1), on("streak", 2)];
  const behind = on("behind", 2);
  const rusty = on("rusty", 12);

  it("saves a streak first, then a weekly goal, then what has waited longest", () => {
    const skills = [skill("fresh"), skill("rusty"), skill("behind", 5), skill("streak"), skill("new")];
    const sessions = [on("fresh", 2), rusty, behind, ...streak];
    expect(next(skills, sessions)).toEqual(["streak", "You're 1 session away from your longest streak streak ever."]);
    expect(next(skills.filter((s) => s.id !== "streak"), sessions)).toEqual(["behind", "4h 30m to go this week"]);
    expect(next([skill("fresh"), skill("rusty"), skill("new")], sessions)).toEqual(["rusty", "Last practiced 12 days ago"]);
    expect(next([skill("fresh"), skill("new")], sessions)).toEqual(["new", "Nothing logged yet"]);
    expect(next([skill("fresh")], sessions)).toEqual(["fresh", "Last practiced 2 days ago"]);
  });
  it("picks the longest streak at risk", () => {
    expect(next([skill("streak"), skill("long")], [...streak, on("long", 1), on("long", 2), on("long", 3)])?.[0]).toBe("long");
  });
  it("says what a streak at risk is up against", () => {
    const run = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => on("a", from + i));
    const nudge = (sessions: Session[]) => next([skill("a")], sessions)?.[1];
    expect(nudge(run(1, 3))).toBe("You're 1 session away from your longest a streak ever.");
    expect(nudge([...run(1, 3), ...run(10, 13)])).toBe("You're 1 session away from matching your longest a streak.");
    expect(nudge([...run(1, 3), ...run(10, 20)])).toBe("15 minutes today keeps your 3-day streak alive.");
  });
  it("leaves out what was practiced today", () => {
    expect(next([skill("a"), skill("b")], [on("a", 0), on("a", 1), rusty])?.[0]).toBe("b");
    expect(next([skill("a")], [on("a", 0)])).toBeNull();
    expect(next([], [])).toBeNull();
  });
  it("rounds what is left of a goal with a fraction", () => {
    expect(next([skill("a", 1.1)], [on("a", 1, 5)])).toEqual(["a", "1h 1m to go this week"]);
  });
});

describe("insightsFor", () => {
  const recent = [on("a", 0, 60), on("a", 0, 30), on("b", 1, 20), on("b", 7, 40), on("b", 27, 10)];
  const read = (sessions: Session[]) => insightsFor([skill("a"), skill("b")], sessions, today);

  it("waits for enough recent practice", () => {
    expect(read(recent.slice(1))).toBeNull();
    expect(read([...recent.slice(1), on("a", 28)])).toBeNull();
    expect(sessionsMissing([...recent.slice(1), on("a", 28)], today)).toBe(1);
  });
  it("sums up the last four weeks", () => {
    const { days, comparison, weekdays, strongest, skills } = read(recent)!;
    expect([days, comparison, strongest]).toEqual([4, "", "Thursday"]);
    expect(weekdays.map((d) => d.minutes)).toEqual([0, 0, 20, 130, 10, 0, 0]);
    expect(skills.map((s) => [s.name, s.minutes])).toEqual([["a", 90], ["b", 70]]);
  });
  it("calls no day the strongest after a single one", () => {
    expect(read([on("a", 0, 60), on("a", 0, 60), on("a", 0), on("b", 1), on("b", 2)])?.strongest).toBeNull();
  });
  it("puts the smallest skills together", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g"];
    const { skills } = insightsFor(ids.map((id) => skill(id)), ids.map((id, i) => on(id, i, 70 - i * 10)), today)!;
    expect(skills.map((s) => [s.name, s.minutes])).toEqual([["a", 70], ["b", 60], ["c", 50], ["d", 40], ["3 others", 60]]);
  });
  it("compares only with four weeks that were tracked from the start", () => {
    expect(read([...recent, on("a", 54)])?.comparison).toBe("");
    expect(read([...recent, on("a", 55)])?.comparison).toBe("3 more than the four weeks before");
    expect(read([...recent, ...[30, 40, 50, 55].map((d) => on("a", d))])?.comparison).toBe("same as the four weeks before");
  });
});
