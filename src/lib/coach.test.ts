import { describe, expect, it } from "vitest";
import { coachingFor, describePractice } from "./coach";
import type { Session } from "./data";
import { addDays } from "./dates";
import { aSession, aSkill } from "./fixtures";

const today = "2026-03-19"; // a Thursday
const skills = [aSkill({ id: "Spanish" }), aSkill({ id: "Guitar" })];
const on = (skill_id: string, daysAgo: number, duration_minutes = 30, notes: string | null = null) => aSession({ skill_id, duration_minutes, practiced_on: addDays(today, -daysAgo), notes });
const days = (...ago: number[]) => ago.map((d) => on("Spanish", d));

describe("the week", () => {
  const week = (sessions: Session[], day = today) => coachingFor({ skills, sessions }, day).week;

  // a Thursday, so four days of this week and the same four of the last one, 7 to 10 days ago
  it("compares with last week by the same day, which the chart doesn't show", () => {
    expect(week([on("Spanish", 0, 60), on("Guitar", 1, 90), on("Guitar", 7, 60), on("Spanish", 5, 500)])).toBe("You're 1h 30m ahead of this point last week, with Spanish up the most.");
    expect(week([on("Spanish", 0), on("Spanish", 8, 90)])).toBe("You're 1h behind this point last week. One longer session would close the gap.");
    expect(week([on("Spanish", 0), on("Spanish", 8, 300)])).toMatch(/^You're 4h 30m behind .+ A short session today is a good start\.$/);
    expect(week([on("Spanish", 0), on("Spanish", 8)])).toBe("You're right where you were at this point last week.");
  });
  it("knows a first week from a return", () => {
    expect(week([on("Spanish", 0)])).toMatch(/^This is your first week/);
    expect(week([on("Spanish", 0), on("Spanish", 20)])).toMatch(/^You're back after a week off/);
  });
  it("looks at last week until there is practice in this one, and leaves out the future", () => {
    expect(week([on("Spanish", 5), on("Spanish", -1)])).toMatch(/^Spanish got the most time last week/);
    expect(week(days(30))).toBe("You last practiced on Feb 17. A short session today is enough to start again.");
    expect(week([])).toBe("");
  });
});

describe("a skill's habit", () => {
  const pattern = (...ago: number[]) => coachingFor({ skills, sessions: days(...ago) }, today).patterns.Spanish;

  it("finds what stands out in twelve weeks", () => {
    expect(pattern(0, 1, 2, 3, 40)).toBe("You practiced on 4 of the last 14 days, up from 0 in the 14 before. Short sessions will keep that going.");
    expect(pattern(0, 1, 30, 31, 32)).toBe("You practice in bursts, with up to 4 weeks in between. One fixed day a week would bridge the gaps.");
    expect(pattern(20, 21, 22, 23, 24)).toMatch(/^You practice in bursts, with up to 2 weeks/); // the break that isn't over counts
    expect(pattern(0, 7, 14, 21, 26)).toBe("Thursday is your day: 4 of your last 5 practice days. A second fixed day would build on it.");
    expect(pattern(0, 3, 6, 9, 12, 15, 18, 21, 24, 27)).toMatch(/^You practice about every 3 days, without long breaks/);
  });
  it("waits for enough practice", () => {
    expect(coachingFor({ skills, sessions: days(0, 1, 2, 3, 90) }, today).patterns).toEqual({});
  });
});

describe("the question", () => {
  const ask = (day: string) => coachingFor({ skills, sessions: [] }, day).questions;

  it("stays for a week, from Monday to Sunday, and differs between skills", () => {
    expect(ask("2026-03-16")).toEqual(ask("2026-03-22"));
    expect(ask("2026-03-23")).not.toEqual(ask("2026-03-22"));
    expect(ask(today).Spanish).not.toBe(ask(today).Guitar);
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
