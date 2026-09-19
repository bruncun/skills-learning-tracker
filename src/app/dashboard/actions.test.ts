import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  redirect: vi.fn(() => {
    throw new Error("redirected");
  }),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { signOut: mocks.signOut } })),
}));

import { signOut } from "./actions";

describe("signOut", () => {
  beforeEach(() => {
    mocks.redirect.mockClear();
    mocks.signOut.mockReset();
  });

  it("ends the Supabase session and redirects to sign-in", async () => {
    mocks.signOut.mockResolvedValue({ error: null });

    await expect(signOut()).rejects.toThrow("redirected");

    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("returns to sign-in if the provider sign-out call fails", async () => {
    mocks.signOut.mockRejectedValue(new Error("Provider unavailable"));

    await expect(signOut()).rejects.toThrow("redirected");

    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });
});
