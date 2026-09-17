import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AppShell } from "./app-shell";

describe("AppShell", () => {
  it("renders an empty main landmark", () => {
    expect(renderToStaticMarkup(<AppShell />)).toBe(
      '<main aria-label="Application shell" class="min-h-dvh"></main>',
    );
  });
});
