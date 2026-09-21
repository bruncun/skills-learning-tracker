import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AuthShell } from "./auth-shell";

describe("AuthShell", () => {
  it("renders the title, form slot, and optional footer", () => {
    const markup = renderToStaticMarkup(
      <AuthShell brand="Skills" footer="Support" title="Sign in">
        <form>Form</form>
      </AuthShell>,
    );

    expect(markup).toContain("<h1");
    expect(markup).toContain("Sign in");
    expect(markup).toContain("<form>Form</form>");
    expect(markup).toContain("Support");
    expect(markup).toContain("bg-[var(--color-bg-primary)]");
  });
});
