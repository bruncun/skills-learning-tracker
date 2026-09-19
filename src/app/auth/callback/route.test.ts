import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ exchangeCodeForSession: vi.fn() }));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { exchangeCodeForSession: mocks.exchangeCodeForSession },
  })),
}));

import { GET } from "./route";

describe("GET /auth/callback", () => {
  beforeEach(() => mocks.exchangeCodeForSession.mockReset());

  it("redirects a valid PKCE code to a safe return path", async () => {
    mocks.exchangeCodeForSession.mockResolvedValue({ error: null });
    const response = await GET(
      new NextRequest("https://skilltrack.test/auth/callback?code=valid&next=%2Fdashboard"),
    );

    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith("valid");
    expect(response.headers.get("location")).toBe("https://skilltrack.test/dashboard");
  });

  it("returns the recoverable sign-in state for missing or failed codes", async () => {
    const missingResponse = await GET(new NextRequest("https://skilltrack.test/auth/callback"));
    mocks.exchangeCodeForSession.mockResolvedValue({ error: new Error("expired") });
    const failedResponse = await GET(
      new NextRequest("https://skilltrack.test/auth/callback?code=expired"),
    );

    expect(missingResponse.headers.get("location")).toBe(
      "https://skilltrack.test/sign-in?error=callback",
    );
    expect(failedResponse.headers.get("location")).toBe(
      "https://skilltrack.test/sign-in?error=callback",
    );
  });
});
