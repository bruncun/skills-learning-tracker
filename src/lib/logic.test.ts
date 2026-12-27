import { describe, expect, it } from "vitest";
import { addDays } from "./dates";
import { formatDuration, parseDuration } from "./duration";
import { streakFor } from "./streaks";

describe("addDays", () => {
  it("crosses months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("streakFor", () => {
  const today = "2026-03-19";
  it("counts a day once, however many sessions it has", () => {
    expect(streakFor([today, today, "2026-03-18"], today)).toEqual({ current: 2, longest: 2, status: "active" });
  });
  it("is at risk when yesterday was the last practice", () => {
    expect(streakFor(["2026-03-17", "2026-03-18"], today)).toEqual({ current: 2, longest: 2, status: "at-risk" });
  });
  it("breaks after a missed day but keeps the longest run", () => {
    expect(streakFor(["2026-03-15", "2026-03-16", "2026-03-17"], today)).toEqual({ current: 0, longest: 3, status: "broken" });
  });
  it("handles no sessions", () => {
    expect(streakFor([], today)).toEqual({ current: 0, longest: 0, status: "broken" });
  });
});

describe("durations", () => {
  it.each([["45", 45], ["1.5", 90], ["1h 30m", 90], ["2h", 120], ["90m", 90]])("parses %s", (input, minutes) => {
    expect(parseDuration(input)).toBe(minutes);
  });
  it.each(["", "0", "-5", "abc", "25h"])("rejects %j", (input) => {
    expect(parseDuration(input)).toBeNull();
  });
  it("formats", () => {
    expect([formatDuration(45), formatDuration(60), formatDuration(95)]).toEqual(["45m", "1h", "1h 35m"]);
  });
});
