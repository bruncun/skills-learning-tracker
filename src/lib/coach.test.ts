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
      "You practiced 4 days this week, mostly Spanish (2h 15m). Your Guitar streak is at risk: you haven't practiced it since yesterday.",
    );
  });
  it("mentions a skill left for a few days", () => {
    expect(week([on("Spanish", 0), on("Guitar", 4), on("Guitar", 9)])).toBe("You practiced 1 day this week, all of it Spanish (30m). You haven't practiced Guitar since Sunday.");
    expect(week([on("Spanish", 0), on("Guitar", 9), on("Guitar", 10)])).toMatch(/You haven't practiced Guitar since Mar 10\.$/);
  });
  it("looks at last week until there is practice in this one, and leaves out the future", () => {
    expect(week([on("Spanish", 5), on("Spanish", -1)])).toMatch(/^You practiced 1 day last week, all of it Spanish/);
    expect(week(days(30))).toBe("You last practiced on Feb 17. A short session today is enough to start again.");
    expect(week([])).toBe("");
  });
});

describe("the habit", () => {
  const pattern = (sessions: Session[]) => coachingFor({ skills, sessions }, today).pattern;

  it("suggests something that fits the habit", () => {
    expect(pattern(days(4, 5, 11, 12, 1))).toMatch(/more on weekends\. Consider/); // Sundays and Saturdays
    expect(pattern(days(0, 1, 2, 3, 6))).toMatch(/more during the week/);
    expect(pattern(days(0, 1, 2, 3, 4, 5, 6))).toMatch(/about as often/);
  });
  it("waits for enough practice", () => {
    expect(pattern(days(0, 1, 2, 3))).toBe("");
  });
});

describe("the nudge", () => {
  const nudge = (...ago: number[]) => coachingFor({ skills, sessions: days(...ago) }, today).nudge;

  it("speaks up for a streak that would end today", () => {
    expect(nudge(1, 2, 3)).toBe("You're 1 session away from your longest Spanish streak ever. 15 minutes today keeps it alive.");
    expect(nudge(1, 2, 10, 11, 12)).toBe("Your Spanish streak is at 2 days. 15 minutes today keeps it alive.");
  });
  it("stays quiet otherwise", () => {
    expect([nudge(0, 1, 2), nudge(1), nudge(2, 3), nudge()]).toEqual(["", "", "", ""]);
  });
});

describe("what AI reads", () => {
  it("holds the facts and four weeks of sessions, but no notes", () => {
    const text = describePractice({ skills, sessions: [on("Spanish", 0, 30, "Verbs"), ...days(1), on("Guitar", 28)] }, today)!;
    expect(text).toContain("Week: You practiced 2 days this week");
    expect(text).toContain("Habit: too early to tell\nStreak at risk: none");
    expect(text.split("newest first:\n")[1].split("\n")).toEqual(["Thu, Mar 19, 2026, Spanish, 30m", "Wed, Mar 18, 2026, Spanish, 30m"]);
    expect(text).not.toContain("Verbs");
  });
  it("says how a skill got close to a milestone, and only then", () => {
    const text = (minutes: number) => describePractice({ skills, sessions: [on("Spanish", 0, 60), on("Spanish", 40, minutes)] }, today)!;
    expect(text(2400)).toContain('Milestones coming up: [{"skill":"Spanish","hours":50,"started":"February 2026","typicalSession":"20h 30m","longestSession":"40h","longestStreak":"1 day","timeOnWeekends":"100%"}]');
    expect(text(2200)).not.toContain("Milestones");
    expect(text(3000)).not.toContain("Milestones");
  });
  it("is null without recent practice", () => {
    expect(describePractice({ skills, sessions: days(28) }, today)).toBeNull();
  });
});
