import { describe, expect, it } from "vitest";

import { createFixtureStreaksAdapter } from "./fixture-adapter";
import { calculateStreakMetrics } from "./domain";

const now = new Date("2026-03-20T00:30:00.000Z");

describe("streak domain", () => {
  it.each([
    [["2026-03-20", "2026-03-19"], "UTC", "active", 2, 2],
    [["2026-03-19", "2026-03-18"], "UTC", "at-risk", 2, 2],
    [["2026-03-17", "2026-03-16"], "UTC", "broken", 0, 2],
    [[], "UTC", "none", 0, 0],
    [["2026-03-19"], "America/New_York", "active", 1, 1],
  ])("calculates %s in %s", (dates, timezone, status, currentDays, longestDays) => {
    expect(calculateStreakMetrics(dates, now, timezone)).toEqual({
      status,
      currentDays,
      longestDays,
    });
  });

  it("uses distinct days and aggregates the overall streak across skills", async () => {
    const adapter = createFixtureStreaksAdapter({
      now: () => now,
      skillIds: ["spanish", "guitar", "drawing"],
      sessions: [
        { skillId: "spanish", practiceDate: "2026-03-20" },
        { skillId: "spanish", practiceDate: "2026-03-20" },
        { skillId: "guitar", practiceDate: "2026-03-19" },
        { skillId: "guitar", practiceDate: "2026-03-18" },
        { skillId: "guitar", practiceDate: "2026-03-14" },
        { skillId: "guitar", practiceDate: "2026-03-13" },
        { skillId: "guitar", practiceDate: "2026-03-12" },
      ],
    });

    await expect(adapter.getDashboardSummary()).resolves.toEqual({
      ok: true,
      value: {
        bySkillId: {
          spanish: { status: "active", currentDays: 1, longestDays: 1 },
          guitar: { status: "at-risk", currentDays: 2, longestDays: 3 },
          drawing: { status: "none", currentDays: 0, longestDays: 0 },
        },
        overall: { status: "active", currentDays: 3, longestDays: 3 },
      },
    });
  });

  it("returns a recoverable unavailable result", async () => {
    await expect(
      createFixtureStreaksAdapter({ failSummary: true }).getDashboardSummary(),
    ).resolves.toEqual({
      ok: false,
      message: "Streaks are unavailable. Try again later.",
    });
  });
});
