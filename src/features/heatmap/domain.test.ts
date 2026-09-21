import { describe, expect, it } from "vitest";

import { createFixtureHeatmapAdapter } from "./fixture-adapter";
import {
  buildHeatmapDataset,
  desktopHeatmapQuery,
  intensityForMinutes,
  mobileHeatmapQuery,
} from "./domain";

const now = new Date("2026-03-01T01:30:00.000Z");
const skills = [
  { id: "spanish", name: "Spanish", color: "#059669" },
  { id: "guitar", name: "Guitar", color: "#8B5CF6" },
];

describe("heatmap domain", () => {
  it("calculates desktop and mobile ranges in the saved timezone", () => {
    expect(desktopHeatmapQuery(now, "America/New_York")).toEqual({
      startDate: "2025-09-01",
      endDate: "2026-02-28",
    });
    expect(mobileHeatmapQuery(now, "America/New_York")).toEqual({
      startDate: "2025-11-30",
      endDate: "2026-02-28",
    });
  });

  it.each([
    [0, "none"],
    [1, "low"],
    [29, "low"],
    [30, "medium"],
    [59, "medium"],
    [60, "high"],
    [119, "high"],
    [120, "very-high"],
  ] as const)("classifies %i minutes as %s", (minutes, expected) => {
    expect(intensityForMinutes(minutes)).toBe(expected);
  });

  it("aggregates date activity, keeps skill details, and separates future dates", () => {
    const dataset = buildHeatmapDataset(
      { startDate: "2026-02-27", endDate: "2026-03-02" },
      [
        { date: "2026-02-28", skill: skills[0], totalMinutes: 20, sessionCount: 1 },
        { date: "2026-02-28", skill: skills[1], totalMinutes: 100, sessionCount: 2 },
      ],
      now,
      "America/New_York",
    );

    expect(dataset.activeDayCount).toBe(1);
    expect(dataset.days).toMatchObject([
      { date: "2026-02-27", state: "empty", intensity: "none" },
      {
        date: "2026-02-28",
        state: "active",
        totalMinutes: 120,
        sessionCount: 3,
        intensity: "very-high",
        detailText: "2026-02-28: 120 minutes across 3 sessions for Guitar, Spanish.",
      },
      { date: "2026-03-01", state: "future", isFuture: true },
      { date: "2026-03-02", state: "future", isFuture: true },
    ]);
    expect(dataset.summaryText).toContain("1 active day and 120 minutes");
  });

  it("provides deterministic all-skill, filtered, empty, and unavailable fixtures", async () => {
    const adapter = createFixtureHeatmapAdapter({
      skills,
      sessions: [
        { skillId: "spanish", durationMinutes: 20, date: "2026-02-28" },
        { skillId: "spanish", durationMinutes: 10, date: "2026-02-28" },
        { skillId: "guitar", durationMinutes: 60, date: "2026-02-28" },
        { skillId: "guitar", durationMinutes: 120, date: "2026-02-27" },
      ],
    });
    const query = { startDate: "2026-02-27", endDate: "2026-02-28" };
    await expect(adapter.listActivity(query)).resolves.toEqual({
      ok: true,
      value: [
        { date: "2026-02-27", skill: skills[1], totalMinutes: 120, sessionCount: 1 },
        { date: "2026-02-28", skill: skills[1], totalMinutes: 60, sessionCount: 1 },
        { date: "2026-02-28", skill: skills[0], totalMinutes: 30, sessionCount: 2 },
      ],
    });
    await expect(adapter.listActivity({ ...query, skillId: "spanish" })).resolves.toEqual({
      ok: true,
      value: [{ date: "2026-02-28", skill: skills[0], totalMinutes: 30, sessionCount: 2 }],
    });
    await expect(
      createFixtureHeatmapAdapter({
        now: () => now,
        sessions: [],
        skills,
        timezone: "America/New_York",
      }).getDataset({ startDate: "2026-02-28", endDate: "2026-03-01" }),
    ).resolves.toMatchObject({
      ok: true,
      value: { days: [{ state: "empty" }, { state: "future" }] },
    });
    await expect(
      adapter.listActivity({ startDate: "2026-02-01", endDate: "2026-02-02" }),
    ).resolves.toEqual({ ok: true, value: [] });
    await expect(
      createFixtureHeatmapAdapter({ failList: true }).listActivity(query),
    ).resolves.toEqual({
      ok: false,
      message: "Heatmap activity is unavailable. Try again later.",
    });
  });
});
