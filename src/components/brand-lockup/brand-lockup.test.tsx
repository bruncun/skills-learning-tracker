import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BrandLockup } from "./brand-lockup";

describe("BrandLockup", () => {
  it("renders its visible name and hides the decorative mark", () => {
    const markup = renderToStaticMarkup(<BrandLockup />);

    expect(markup).toContain("SkillTrack");
    expect(markup).toContain('aria-hidden="true"');
  });
});
