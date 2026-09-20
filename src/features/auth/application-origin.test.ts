import { describe, expect, it } from "vitest";

import { getApplicationOrigin } from "./application-origin";

describe("getApplicationOrigin", () => {
  it("uses the forwarded preview host instead of a different Origin header", () => {
    expect(
      getApplicationOrigin(
        new Headers({
          origin: "https://skills.example.com",
          "x-forwarded-host": "skills-git-pr-34-team.vercel.app",
          "x-forwarded-proto": "https",
        }),
      ),
    ).toBe("https://skills-git-pr-34-team.vercel.app");
  });

  it("uses the request origin when a forwarded host is unavailable", () => {
    expect(getApplicationOrigin(new Headers({ origin: "https://skilltrack.test" }))).toBe(
      "https://skilltrack.test",
    );
  });

  it("uses the Vercel deployment URL before the local fallback", () => {
    expect(
      getApplicationOrigin(new Headers(), { VERCEL_URL: "skills-git-pr-34-team.vercel.app" }),
    ).toBe("https://skills-git-pr-34-team.vercel.app");
  });

  it("does not use a wildcard URL as an auth callback origin", () => {
    expect(
      getApplicationOrigin(new Headers({ origin: "https://skills-git-pr-34-team.vercel.app" }), {
        VERCEL_URL: "*-brunos-projects-team.vercel.app",
      }),
    ).toBe("https://skills-git-pr-34-team.vercel.app");
  });
});
