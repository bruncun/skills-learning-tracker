import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { StreakSummary } from "./streak-summary";

describe("StreakSummary", () => {
  it("gives current and longest values contextual accessible names", () => {
    const markup = renderToStaticMarkup(
      <StreakSummary
        metrics={{ currentDays: 12, longestDays: 18, status: "active" }}
        name="Guitar"
      />,
    );

    expect(markup).toContain("Current Guitar streak: 12 days");
    expect(markup).toContain("Longest Guitar streak: 18 days");
    expect(markup).toContain("Active today");
  });

  it("uses non-punitive at-risk copy", () => {
    const markup = renderToStaticMarkup(
      <StreakSummary
        metrics={{ currentDays: 4, longestDays: 8, status: "at-risk" }}
        name="Spanish"
      />,
    );

    expect(markup).toContain("Practice today to continue");
  });
});
