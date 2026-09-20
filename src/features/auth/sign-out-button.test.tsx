import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SignOutButton } from "./sign-out-button";

describe("SignOutButton", () => {
  it("renders an accessible sign-out submit control", () => {
    const markup = renderToStaticMarkup(<SignOutButton />);

    expect(markup).toContain('type="submit"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain("Sign out");
  });
});
