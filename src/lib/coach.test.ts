import { describe, expect, it } from "vitest";
import { coachingFor, describePractice } from "./coach";
import type { Session, Skill } from "./data";
import { addDays } from "./dates";

const today = "2026-03-19"; // a Thursday
const skill = (id: string): Skill => ({ id, name: id, color: "#059669", goal_type: null, goal_hours: null, created_at: "" });
const skills = [skill("Spanish"), skill("Guitar")];
const on = (skill_id: string, daysAgo: number, duration_minutes = 30, notes: string | null = null): Session => ({ id: `${skill_id}-${daysAgo}`, skill_id, duration_minutes, practiced_on: addDays(today, -daysAgo), notes, created_at: "" });
const days = (...ago: number[]) => ago.map((d) => on("Spanish", d));

describe("the week", () => {
  const week = (sessions: Session[], day = today) => coachingFor({ skills, sessions }, day).week;

  it("says how often, on what, and which streak is at risk", () => {
    expect(week([on("Spanish", 0, 60), on("Spanish", 3, 75), on("Guitar", 1), on("Guitar", 2)])).toBe(
      "4 days of practice this week, most of it Spanish (2h 15m).", // Guitar's streak ends tonight, which the nudge says
    );
  });
  it("names no favorite when the time is shared", () => {
    expect(week([on("Spanish", 0), on("Guitar", 1)])).toBe("2 days of practice this week, 1h in all.");
  });
  it("mentions a skill left for a few days", () => {
    expect(week([on("Spanish", 0), on("Guitar", 4), on("Guitar", 9)])).toBe("1 day of practice this week, all of it Spanish (30m). Guitar has been waiting since Sunday.");
    expect(week([on("Spanish", 0), on("Guitar", 9), on("Guitar", 10)])).toMatch(/Guitar has been waiting since Mar 10\.$/);
  });
  it("looks at last week until there is practice in this one, and leaves out the future", () => {
    expect(week([on("Spanish", 5), on("Spanish", -1)])).toMatch(/^1 day of practice last week, all of it Spanish/);
    expect(week(days(30))).toBe("You last practiced on Feb 17. A short session today is enough to start again.");
    expect(week([])).toBe("");
  });
});

describe("the habit", () => {
  const pattern = (sessions: Session[]) => coachingFor({ skills, sessions }, today).pattern;

  it("suggests something that fits the habit", () => {
    expect(pattern(days(4, 5, 11, 12, 1))).toMatch(/^Weekends are when/); // Sundays and Saturdays
    expect(pattern(days(0, 1, 2, 3, 6))).toMatch(/^Weekdays are when/);
    expect(pattern(days(0, 1, 2, 3, 4, 5, 6))).toMatch(/as often on weekdays/);
  });
  it("waits for enough practice", () => {
    expect(pattern(days(0, 1, 2, 3))).toBe("");
  });
});

describe("the nudge", () => {
  const nudge = (...ago: number[]) => coachingFor({ skills, sessions: days(...ago) }, today).nudge;

  it("speaks up for a streak that would end today", () => {
    expect(nudge(1, 2, 3)).toBe("Practice Spanish today and 4 days in a row will be your new record.");
    expect(nudge(1, 2, 10, 11, 12)).toBe("Practice Spanish today to make it 3 days in a row.");
  });
  it("stays quiet otherwise", () => {
    expect([nudge(0, 1, 2), nudge(1), nudge(2, 3), nudge()]).toEqual(["", "", "", ""]);
  });
});

describe("what AI reads", () => {
  const read = (sessions: Session[]) => JSON.parse(describePractice({ skills, sessions }, today)!.split("\n")[0]);

  it("holds the numbers and four weeks of sessions, but no notes", () => {
    const sessions = [on("Spanish", 0, 30, "Verbs"), ...days(1), on("Guitar", 5, 60), on("Guitar", 28)];
    const text = describePractice({ skills, sessions }, today)!;
    expect(text.split("newest first:\n")[1].split("\n")).toEqual(["Thu, Mar 19, 2026, Spanish, 30m", "Wed, Mar 18, 2026, Spanish, 30m", "Sat, Mar 14, 2026, Guitar, 1h"]);
    expect(text).not.toContain("Verbs");
    expect(read(sessions)).toMatchObject({
      thisWeekSinceMonday: { days: 2, time: "1h", bySkill: { Spanish: { days: 2, time: "1h" } } },
      lastWeek: { days: 1, time: "1h" },
      lastFourWeeks: { days: 3, time: "2h" },
      skills: [{ name: "Spanish", streakDays: 2, streakEndsToday: false }, { name: "Guitar", total: "1h 30m", lastPracticed: "Sat, Mar 14, 2026", streakDays: 0 }],
    });
  });
  it("says which streak ends today and which milestone is close", () => {
    expect(read(days(1, 2)).skills).toMatchObject([{ streakEndsToday: true }, { name: "Guitar" }]);
    expect(read([...days(1, 2), on("Guitar", 1), on("Guitar", 2), on("Guitar", 3)]).streakToSave).toBe("Guitar"); // the longest, as in "Practice next"
    const soon = (minutes: number) => read([on("Spanish", 0, 60), on("Spanish", 40, minutes)]).skills[0].milestoneSoon;
    expect([soon(2200), soon(2400), soon(3000)]).toEqual([undefined, 50, undefined]);
  });
  it("is null without recent practice", () => {
    expect(describePractice({ skills, sessions: days(28) }, today)).toBeNull();
  });
});
