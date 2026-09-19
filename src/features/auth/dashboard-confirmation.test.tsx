import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DashboardConfirmation } from "./dashboard-confirmation";

describe("DashboardConfirmation", () => {
  it("renders an accessible heading and shared sign-out button", () => {
    const markup = renderToStaticMarkup(<DashboardConfirmation />);

    expect(markup).toContain('aria-labelledby="dashboard-title"');
    expect(markup).toContain("Your private practice space is ready.");
    expect(markup).toContain("Sign out");
    expect(markup).toContain("rounded-[var(--radius-md)]");
  });
});
