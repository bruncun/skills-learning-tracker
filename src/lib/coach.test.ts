import { describe, expect, it } from "vitest";
import { describePractice, patternInWords, questionAbout, weekInWords } from "./coach";
import type { Session, Skill } from "./data";
import { addDays } from "./dates";

const today = "2026-03-19"; // a Thursday
const skill = (id: string): Skill => ({ id, name: id, color: "#059669", goal_type: null, goal_hours: null, created_at: "" });
const skills = [skill("Spanish"), skill("Guitar")];
const on = (skill_id: string, daysAgo: number, duration_minutes = 30, notes: string | null = null): Session => ({ id: `${skill_id}-${daysAgo}`, skill_id, duration_minutes, practiced_on: addDays(today, -daysAgo), notes, created_at: "" });
const days = (...ago: number[]) => ago.map((d) => on("Spanish", d));

describe("weekInWords", () => {
  const week = (sessions: Session[], day = today) => weekInWords({ skills, sessions }, day);

  it("says how often, on what, and which streak is at risk", () => {
    expect(week([on("Spanish", 0, 60), on("Spanish", 3, 75), on("Guitar", 1), on("Guitar", 2)])).toBe(
      "You practiced 4 days this week, mostly Spanish (2h 15m). Your 2-day Guitar streak is at risk: you last practiced it yesterday.",
    );
  });
  it("mentions a skill left for a few days", () => {
    expect(week([on("Spanish", 0), on("Guitar", 4), on("Guitar", 9)])).toBe("You practiced 1 day this week, all of it Spanish (30m). You haven't practiced Guitar since Sunday.");
    expect(week([on("Spanish", 0), on("Guitar", 9), on("Guitar", 10)])).toMatch(/You haven't practiced Guitar since Mar 10\.$/);
  });
  it("mentions hours passed this week", () => {
    expect(week([on("Spanish", 0, 60), on("Spanish", 20, 590)])).toBe("You practiced 1 day this week, all of it Spanish (1h). You also passed 10 hours of Spanish.");
  });
  it("looks at last week until there is practice in this one, and leaves out the future", () => {
    expect(week([on("Spanish", 5), on("Spanish", -1)])).toMatch(/^You practiced 1 day last week, all of it Spanish/);
    expect(week(days(30))).toBe("You last practiced on Feb 17. A short session today is enough to start again.");
    expect(week([])).toBe("");
    expect(week(days(3, 4, 5), addDays(today, -3))).toMatch(/^You practiced 1 day this week.* Last week it was 2 days\.$/);
  });
});

describe("patternInWords", () => {
  const pattern = (sessions: Session[]) => patternInWords({ skills, sessions }, today);

  it("suggests something that fits the habit", () => {
    expect(pattern(days(4, 5, 11, 12, 1))).toMatch(/more on weekends\. Consider/); // Sundays and Saturdays
    expect(pattern(days(0, 1, 2, 3, 6))).toMatch(/more during the week/);
    expect(pattern(days(0, 1, 2, 3, 4, 5))).toMatch(/haven't practiced on a Friday/);
    expect(pattern([...days(0, 1, 2, 3, 4, 5, 6), on("Spanish", 7)])).toMatch(/^Thursday is your strongest day/);
    expect(pattern(days(0, 1, 2, 3, 4, 5, 6))).toMatch(/spread evenly/);
  });
  it("waits for enough practice", () => {
    expect(pattern(days(0, 1, 2, 3))).toBe("");
  });
});

describe("describePractice", () => {
  it("holds the facts and four weeks of sessions, with shortened notes on one line", () => {
    const text = describePractice({ skills, sessions: [on("Spanish", 0, 30, "Verbs\n\nslowly"), ...days(1, 2, 3), on("Spanish", 27, 30, "x".repeat(999)), on("Guitar", 28, 30, "old")] }, today)!;
    expect(text).toContain("You practiced 4 days this week");
    expect(text).toContain("Spanish: 2h 30m in total, streak now 4 days, longest 4 days.");
    expect(text).toMatch(/, Spanish, 30 minutes: Verbs slowly\n/);
    expect(text.match(/x+$/)![0]).toHaveLength(300);
    expect(text).not.toMatch(/Guitar|old/);
  });
  it("is null with too little practice", () => {
    expect(describePractice({ skills, sessions: days(0, 1, 2, 28) }, today)).toBeNull();
  });
});

it("asks something else the next day", () => {
  expect(questionAbout(skills[0], today)).toContain("Spanish");
  expect(questionAbout(skills[0], today)).not.toBe(questionAbout(skills[0], addDays(today, 1)));
});
