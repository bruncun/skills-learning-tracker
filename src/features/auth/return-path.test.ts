import { describe, expect, it } from "vitest";

import { getSafeReturnPath } from "./return-path";

describe("getSafeReturnPath", () => {
  it("accepts local paths", () => {
    expect(getSafeReturnPath("/dashboard?view=today")).toBe("/dashboard?view=today");
  });

  it.each([
    undefined,
    null,
    "",
    "dashboard",
    "https://example.com",
    "//example.com",
    "/\\example.com",
  ])("uses the dashboard for unsafe paths: %s", (value) => {
    expect(getSafeReturnPath(value)).toBe("/dashboard");
  });
});
