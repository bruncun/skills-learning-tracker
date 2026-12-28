import { describe, expect, it } from "vitest";
import type { Session } from "./data";
import { monthSummary, yearSummary } from "./progress";

const session = (practiced_on: string, duration_minutes: number): Session => ({
  id: practiced_on + duration_minutes, skill_id: "a", duration_minutes, practiced_on, notes: null, created_at: "",
});
const sessions = [session("2026-12-20", 45), session("2026-12-20", 30), session("2026-10-02", 60), session("2024-01-01", 600)];

describe("the calendars in words", () => {
  it("sums up the year, counting a day once and leaving out older practice", () => {
    expect(yearSummary(sessions, "2025-12-22", "2026-12-28")).toBe("You practiced on 2 days, 2h 15m in all. Your busiest month was December.");
    expect(yearSummary([], "2025-12-22", "2026-12-28")).toBe("No practice in the past year.");
  });
  it("sums up a month", () => {
    expect(monthSummary(sessions, "2026-12")).toBe("practiced on 1 day, 1h 15m in all");
    expect(monthSummary(sessions, "2026-11")).toBe("no practice");
  });
});
