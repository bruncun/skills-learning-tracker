import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ refreshSupabaseSession: vi.fn() }));

vi.mock("@/lib/supabase/proxy", () => ({
  copyResponseCookies: (_source: NextResponse, target: NextResponse) => target,
  refreshSupabaseSession: mocks.refreshSupabaseSession,
}));

import { proxy } from "./proxy";

describe("auth proxy", () => {
  beforeEach(() => {
    mocks.refreshSupabaseSession.mockResolvedValue({ claims: null, response: NextResponse.next() });
  });

  it("keeps the landing page public", async () => {
    const response = await proxy(new NextRequest("https://skilltrack.test/"));

    expect(response.headers.get("location")).toBeNull();
  });

  it("redirects unauthenticated application requests to a safe sign-in URL", async () => {
    const response = await proxy(new NextRequest("https://skilltrack.test/dashboard?view=today"));

    expect(response.headers.get("location")).toBe(
      "https://skilltrack.test/sign-in?next=%2Fdashboard%3Fview%3Dtoday",
    );
  });

  it("redirects an authenticated sign-in request to the requested safe path", async () => {
    mocks.refreshSupabaseSession.mockResolvedValue({
      claims: { sub: "user-id" },
      response: NextResponse.next(),
    });
    const response = await proxy(
      new NextRequest("https://skilltrack.test/sign-in?next=%2Fdashboard"),
    );

    expect(response.headers.get("location")).toBe("https://skilltrack.test/dashboard");
  });
});
