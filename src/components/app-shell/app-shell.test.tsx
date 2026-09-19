import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AppShell } from "./app-shell";

describe("AppShell", () => {
  it("renders a skip link and labelled main landmark", () => {
    const markup = renderToStaticMarkup(
      <AppShell>
        <p>Content</p>
      </AppShell>,
    );

    expect(markup).toContain('href="#main-content"');
    expect(markup).toContain(
      '<main aria-label="Main content" id="main-content"><p>Content</p></main>',
    );
  });
});
