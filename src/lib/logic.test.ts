import { describe, expect, it } from "vitest";
import { addDays } from "./dates";
import { formatDuration, parseDuration } from "./duration";
import { firstLetter } from "./format";
import { ownPractice } from "./guest-store";
import { sampleData } from "./sample";
import { streakFor } from "./streaks";

describe("addDays", () => {
  it("crosses months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("streakFor", () => {
  const streakOn = (days: string[]) => streakFor(days.map((practiced_on) => ({ practiced_on })), today);
  const today = "2026-03-19";
  it("counts a day once, however many sessions it has", () => {
    expect(streakOn([today, today, "2026-03-18"])).toEqual({ current: 2, longest: 2, status: "active" });
  });
  it("is at risk when yesterday was the last practice", () => {
    expect(streakOn(["2026-03-17", "2026-03-18"])).toEqual({ current: 2, longest: 2, status: "at-risk" });
  });
  it("breaks after a missed day but keeps the longest run", () => {
    expect(streakOn(["2026-03-15", "2026-03-16", "2026-03-17"])).toEqual({ current: 0, longest: 3, status: "broken" });
  });
  it("handles no sessions", () => {
    expect(streakOn([])).toEqual({ current: 0, longest: 0, status: "broken" });
  });
});

describe("firstLetter", () => {
  it("keeps an emoji whole", () => {
    expect(["🎸 Bass", "👩‍💻 Code", " piano", ""].map(firstLetter)).toEqual(["🎸", "👩‍💻", "p", ""]);
  });
});

describe("durations", () => {
  it.each([["45", 45], ["1.5", 90], ["1h 30m", 90], ["2h", 120], ["90m", 90], ["1h30", 90], ["1:30", 90], ["2 hours", 120], ["1 hr 5", 65], ["90 mins", 90]])("parses %s", (input, minutes) => {
    expect(parseDuration(input)).toBe(minutes);
  });
  it.each(["", "0", "-5", "abc", "25h", "1:75"])("rejects %j", (input) => {
    expect(parseDuration(input)).toBeNull();
  });
  it("formats", () => {
    expect([formatDuration(45), formatDuration(60), formatDuration(95)]).toEqual(["45m", "1h", "1h 35m"]);
  });
});

describe("sampleData", () => {
  const today = "2027-03-02";
  const { skills, sessions } = sampleData(today);
  const days = sessions.map((s) => s.practiced_on);
  it("keeps every skill and session, with the streak ending today", () => {
    expect([skills.length, sessions.length]).toEqual([6, 47]);
    expect(streakFor(sessions, today)).toEqual({ current: 8, longest: 8, status: "active" });
  });
  it("covers three to four months, never the future", () => {
    expect(days[0]).toBe(today);
    expect(days.at(-1)! < addDays(today, -90) && days.at(-1)! > addDays(today, -125)).toBe(true);
  });
});

describe("ownPractice", () => {
  const sample = sampleData("2027-03-02");
  it("leaves an untouched demo behind", () => {
    expect(ownPractice(sample)).toEqual({ skills: [], sessions: [] });
  });
  it("keeps added sessions with their skill, under new ids", () => {
    const added = { ...sample.sessions[0], id: "new", skill_id: "skill-2" };
    const own = ownPractice({ ...sample, sessions: [added, ...sample.sessions] });
    expect(own.skills.map((s) => s.name)).toEqual(["Guitar"]);
    expect(own.skills[0].id).not.toBe("skill-2");
    expect(own.sessions).toEqual([{ ...added, skill_id: own.skills[0].id }]);
  });
});
