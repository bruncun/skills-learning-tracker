import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { buildHeatmapDataset, type DailySkillActivity } from "./domain";
import { HeatmapCalendar } from "./heatmap-calendar";

const activity: DailySkillActivity[] = [
  {
    date: "2026-09-20",
    sessionCount: 2,
    skill: { color: "#059669", id: "guitar", name: "Guitar" },
    totalMinutes: 120,
  },
];
const dataset = buildHeatmapDataset(
  { endDate: "2026-09-21", startDate: "2026-09-19" },
  activity,
  new Date("2026-09-21T12:00:00Z"),
  "UTC",
);

describe("HeatmapCalendar", () => {
  it("provides an accessible compact filter, summary, intensity legend, and contextual days", () => {
    const markup = renderToStaticMarkup(
      <HeatmapCalendar dataset={dataset} skills={[activity[0].skill]} />,
    );
    expect(markup).toContain("All skills");
    expect(markup).toContain('aria-label="Filter practice activity by skill"');
    expect(markup).not.toContain('for="heatmap-skill-filter"');
    expect(markup).toContain(dataset.summaryText);
    expect(markup).toContain("120+ minutes");
    expect(markup).toContain("Guitar, 120 minutes");
  });

  it("keeps the heading and filter when loading or failed", () => {
    const loading = renderToStaticMarkup(<HeatmapCalendar isLoading skills={[]} />);
    const failure = renderToStaticMarkup(<HeatmapCalendar error="Unavailable" skills={[]} />);
    expect(loading).toContain("Practice activity");
    expect(loading).toContain("Loading practice activity");
    expect(failure).toContain("Practice activity");
    expect(failure).toContain("Unavailable");
  });
});
