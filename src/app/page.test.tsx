import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./dashboard/guest-dashboard-client", () => ({
  GuestDashboardClient: () => <div>Guest dashboard content</div>,
}));

import HomePage from "./page";

describe("HomePage", () => {
  it("provides labelled guest controls and a semantic sign-in link", () => {
    const markup = renderToStaticMarkup(<HomePage />);

    expect(markup).toContain('aria-label="Guest user"');
    expect(markup).toContain(">?</span>");
    expect(markup).toContain('href="/sign-in"');
    expect(markup).toContain(">Sign in</a>");
    expect(markup.indexOf(">Sign in</a>")).toBeLessThan(markup.indexOf('aria-label="Guest user"'));
  });
});
