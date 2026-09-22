import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { createFixtureSessionsAdapter } from "@/features/sessions/fixture-adapter";
import { createFixtureSkillsAdapter } from "@/features/skills/fixture-adapter";
import { createFixtureStreaksAdapter } from "@/features/streaks/fixture-adapter";

import { celebrationTargets, DashboardClient } from "./dashboard-client";
import { createGuestDashboardContracts } from "./guest-dashboard-client";

describe("DashboardClient", () => {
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
