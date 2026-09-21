import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { createFixtureSessionsAdapter } from "@/features/sessions/fixture-adapter";
import { createFixtureSkillsAdapter } from "@/features/skills/fixture-adapter";

import { DashboardClient } from "./dashboard-client";

describe("DashboardClient", () => {
  it("keeps the skills and sessions contracts at the dashboard boundary", () => {
    const markup = renderToStaticMarkup(
      <DashboardClient
        sessions={createFixtureSessionsAdapter()}
        skills={createFixtureSkillsAdapter()}
      />,
    );

    expect(markup).toContain("Dashboard");
    expect(markup).toContain("Recent sessions");
  });
});
