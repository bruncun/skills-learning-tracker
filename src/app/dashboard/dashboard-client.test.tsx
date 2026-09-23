import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { createFixtureSessionsAdapter } from "@/features/sessions/fixture-adapter";
import { createFixtureSkillsAdapter } from "@/features/skills/fixture-adapter";
import { createFixtureStreaksAdapter } from "@/features/streaks/fixture-adapter";
import type { DailySkillActivity } from "@/features/heatmap/domain";

import {
  celebrationTargets,
  DashboardClient,
  desktopQueryForToday,
  replaceActivityForDates,
  targetedRefreshQueries,
} from "./dashboard-client";
import { createGuestDashboardContracts } from "./guest-dashboard-client";

describe("DashboardClient", () => {
  it("uses the saved local day for a six-month desktop range", () => {
    expect(desktopQueryForToday("2026-09-21")).toEqual({
      startDate: "2026-04-01",
      endDate: "2026-09-21",
    });
  });

  it("replaces only activity for targeted dates", () => {
    const activity = [
      {
        date: "2026-09-20",
        sessionCount: 1,
        skill: { id: "skill-1", name: "Spanish", color: "#000000" },
        totalMinutes: 30,
      },
      {
        date: "2026-09-21",
        sessionCount: 1,
        skill: { id: "skill-2", name: "Guitar", color: "#ffffff" },
        totalMinutes: 45,
      },
    ] satisfies DailySkillActivity[];
    const replacement = [
      {
        date: "2026-09-20",
        sessionCount: 2,
        skill: { id: "skill-1", name: "Spanish", color: "#000000" },
        totalMinutes: 60,
      },
    ] satisfies DailySkillActivity[];

    expect(replaceActivityForDates(activity, ["2026-09-20"], replacement)).toEqual([
      activity[1],
      replacement[0],
    ]);
  });

  it("requests only visible affected dates and applies the selected skill filter", () => {
    const activityKeys = [
      { skillId: "skill-1", practiceDate: "2026-09-20" },
      { skillId: "skill-2", practiceDate: "2026-09-20" },
      { skillId: "skill-2", practiceDate: "2026-09-21" },
      { skillId: "skill-1", practiceDate: "2026-08-31" },
    ];

    expect(
      targetedRefreshQueries({ startDate: "2026-09-01", endDate: "2026-09-30" }, activityKeys),
    ).toEqual([
      { startDate: "2026-09-20", endDate: "2026-09-20" },
      { startDate: "2026-09-21", endDate: "2026-09-21" },
    ]);
    expect(
      targetedRefreshQueries(
        { startDate: "2026-09-01", endDate: "2026-09-30", skillId: "skill-1" },
        activityKeys,
      ),
    ).toEqual([{ startDate: "2026-09-20", endDate: "2026-09-20", skillId: "skill-1" }]);
  });

  it("celebrates only active streaks that increase after a session refresh", () => {
    const previous = {
      bySkillId: {
        "skill-1": { currentDays: 2, longestDays: 2, status: "active" as const },
        "skill-2": { currentDays: 1, longestDays: 3, status: "at-risk" as const },
      },
      overall: { currentDays: 2, longestDays: 2, status: "active" as const },
    };
    const next = {
      bySkillId: {
        "skill-1": { currentDays: 3, longestDays: 3, status: "active" as const },
        "skill-2": { currentDays: 2, longestDays: 3, status: "at-risk" as const },
      },
      overall: { currentDays: 3, longestDays: 3, status: "active" as const },
    };

    expect(celebrationTargets(previous, next, ["skill-1", "skill-1", "skill-2"])).toEqual({
      overall: true,
      skillIds: ["skill-1"],
    });
    expect(celebrationTargets(next, next, ["skill-1"])).toEqual({
      overall: false,
      skillIds: [],
    });
  });

  it("keeps the skills and sessions contracts at the dashboard boundary", () => {
    const markup = renderToStaticMarkup(
      <DashboardClient
        sessions={createFixtureSessionsAdapter()}
        skills={createFixtureSkillsAdapter()}
        streaks={createFixtureStreaksAdapter()}
      />,
    );

    expect(markup).toContain("Dashboard");
    expect(markup).toContain("Recent sessions");
    expect(markup).toContain("lg:grid-cols-3");
    expect(markup).toContain("lg:col-span-2");
    expect(markup).not.toContain("lg:items-start");
    expect(markup).not.toContain("Streak summary");
    expect(markup).not.toContain("Practice activity");
  });

  it("refreshes guest skill summaries from the same ephemeral session state", async () => {
    const { sessions, skills } = createGuestDashboardContracts();
    const before = await skills.list(["skill-1"]);
    if (!before.ok) throw new Error("Fixture Skills must be available.");
    const beforeSummary = before.value[0]?.summary;
    if (!beforeSummary) throw new Error("Fixture Skill must be available.");

    await sessions.create({
      skillId: "skill-1",
      duration: "45",
      practiceDate: "2026-09-21",
      notes: "Guest practice",
    });

    const after = await skills.list(["skill-1"]);
    if (!after.ok) throw new Error("Fixture Skills must be available.");
    expect(after.value[0]?.summary).toMatchObject({
      sessionCount: beforeSummary.sessionCount + 1,
      totalHours: beforeSummary.totalHours + 0.75,
      weekHours: beforeSummary.weekHours + 0.75,
    });
  });
});
