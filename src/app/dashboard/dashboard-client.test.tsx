import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { createFixtureSessionsAdapter } from "@/features/sessions/fixture-adapter";
import { createFixtureSkillsAdapter } from "@/features/skills/fixture-adapter";
import { createFixtureStreaksAdapter } from "@/features/streaks/fixture-adapter";

import { DashboardClient } from "./dashboard-client";
import { createGuestDashboardContracts } from "./guest-dashboard-client";

describe("DashboardClient", () => {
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
    });
  });
});
