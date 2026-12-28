import { describe, expect, it } from "vitest";
import type { Skill } from "./data";
import { aSession, aSkill } from "./fixtures";
import { byMonth, byWeek, goalToSuggest, paceFor, ticks } from "./progress";
import { clock, elapsed, parseTimer, pauseTimer, resumeTimer, startTimer, timerMinutes } from "./timer";

const session = (practiced_on: string, duration_minutes: number) => aSession({ practiced_on, duration_minutes });
const skill = (goal_type: Skill["goal_type"], goal_hours: number | null) => aSkill({ goal_type, goal_hours });

describe("timer", () => {
  const start = new Date(2026, 2, 19, 23, 50).getTime();
  const minute = 60000;
  it("counts running time only", () => {
    const paused = pauseTimer(startTimer("a", start), start + 10 * minute);
    expect(elapsed(paused, start + 99 * minute)).toBe(10 * minute);
    expect(elapsed(resumeTimer(paused, start + 100 * minute), start + 105 * minute)).toBe(15 * minute);
  });
  it("counts for the day it started, even past midnight", () => {
    expect(resumeTimer(pauseTimer(startTimer("a", start), start + 30 * minute), start + 31 * minute).day).toBe("2026-03-19");
  });
  it("never goes backwards when the clock is changed", () => {
    expect(elapsed(startTimer("a", start), start - minute)).toBe(0);
  });
  it("gives the log form between a minute and a day", () => {
    expect(timerMinutes(startTimer("a", start), start + 5000)).toBe(1);
    expect(timerMinutes(startTimer("a", start), start + 25.6 * minute)).toBe(26);
    expect(timerMinutes(startTimer("a", start), start + 9999 * minute)).toBe(1440);
  });
  it("formats", () => {
    expect([clock(0), clock(754), clock(3754)]).toEqual(["00:00", "12:34", "1:02:34"]);
  });
  it("ignores damaged storage", () => {
    expect([null, "{", "{}", '{"skillId":"a","day":"x","banked":0,"since":null}'].map(parseTimer)).toEqual([null, null, null, null]);
    expect(parseTimer(JSON.stringify(startTimer("a", start)))).toEqual(startTimer("a", start));
  });
});

describe("trend", () => {
  // 2026-03-19 is a Thursday
  it("groups weeks from Monday to Sunday", () => {
    const weeks = byWeek([session("2026-03-16", 30), session("2026-03-15", 20), session("2026-03-09", 5), session("2025-01-01", 99)], "2026-03-19", 2);
    expect(weeks).toEqual([{ start: "2026-03-09", minutes: 25 }, { start: "2026-03-16", minutes: 30 }]);
  });
  it("groups months across a new year", () => {
    expect(byMonth([session("2025-12-31", 40), session("2026-01-01", 10)], "2026-01-31", 2)).toEqual([
      { start: "2025-12-01", minutes: 40 },
      { start: "2026-01-01", minutes: 10 },
    ]);
  });
  it("picks round axis steps that cover the tallest bar", () => {
    expect(ticks(0)).toEqual([0, 15, 30]);
    expect(ticks(200)).toEqual([0, 60, 120, 180, 240]);
    for (const max of [1, 59, 61, 700, 5000, 60000]) expect(ticks(max).at(-1)).toBeGreaterThanOrEqual(max);
  });
});

describe("paceFor", () => {
  const today = "2026-03-19";
  it("judges a weekly goal on full days only", () => {
    // three of seven days gone: 3h of a 7h goal is on pace
    expect(paceFor(skill("weekly", 7), [session("2026-03-17", 180)], today)).toMatchObject({ status: "on-pace", text: "1h a day gets you there by Sunday." });
    expect(paceFor(skill("weekly", 7), [session("2026-03-17", 179)], today)?.status).toBe("behind");
    expect(paceFor(skill("weekly", 7), [], "2026-03-16")?.status).toBe("on-pace");
    expect(paceFor(skill("weekly", 7), [session("2026-03-17", 420)], today)?.status).toBe("reached");
  });
  it("projects a total goal from the last four weeks", () => {
    // 20h done, 5h a week, 80h left: 16 weeks
    const own = [session("2026-03-18", 600), session("2026-03-01", 600), session("2026-01-01", 0)];
    expect(paceFor(skill("total", 100), own, today)).toMatchObject({ label: "5h a week", text: "At your recent pace, you'll get there around July 2026." });
  });
  it("doesn't guess without recent practice or a goal", () => {
    expect(paceFor(skill("total", 100), [session("2026-01-01", 600)], today)?.status).toBe("idle");
    expect(paceFor(skill(null, null), [], today)).toBeNull();
  });
});

describe("a suggested goal", () => {
  it("is the last four weeks' average to the half hour, once two of them have practice", () => {
    expect(goalToSuggest([session("2026-03-18", 120), session("2026-03-10", 150)], "2026-03-19")).toBe(1);
    expect(goalToSuggest([session("2026-03-18", 5), session("2026-03-10", 5)], "2026-03-19")).toBe(0.5);
    expect(goalToSuggest([session("2026-03-18", 120), session("2026-03-17", 150)], "2026-03-19")).toBeNull();
    expect(goalToSuggest([session("2026-03-18", 120), session("2026-01-10", 150)], "2026-03-19")).toBeNull();
  });
});
