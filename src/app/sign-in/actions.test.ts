import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consoleError: vi.fn(),
  headers: vi.fn(),
  signInWithOtp: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { signInWithOtp: mocks.signInWithOtp } })),
}));

import { requestMagicLink } from "./actions";

const idleState = { email: "", fieldError: null, message: null, status: "idle" as const };

describe("requestMagicLink", () => {
  beforeEach(() => {
    mocks.consoleError.mockReset();
    mocks.headers.mockResolvedValue(new Headers({ origin: "https://skilltrack.test" }));
    mocks.signInWithOtp.mockReset();
    vi.spyOn(console, "error").mockImplementation(mocks.consoleError);
  });

  it("maps invalid email to an associated field error", async () => {
    const formData = new FormData();
    formData.set("email", "not-an-email");

    await expect(requestMagicLink(idleState, formData)).resolves.toEqual({
      email: "not-an-email",
      fieldError: "Enter a valid email address.",
      message: null,
      status: "error",
    });
    expect(mocks.signInWithOtp).not.toHaveBeenCalled();
  });

  it("requests a passwordless link with account creation and a safe callback", async () => {
    mocks.signInWithOtp.mockResolvedValue({ error: null });
    const formData = new FormData();
    formData.set("email", "learner@example.com");
    formData.set("next", "/dashboard");

    await expect(requestMagicLink(idleState, formData)).resolves.toMatchObject({
      email: "learner@example.com",
      status: "sent",
    });
    expect(mocks.signInWithOtp).toHaveBeenCalledWith({
      email: "learner@example.com",
      options: {
        emailRedirectTo: "https://skilltrack.test/auth/callback?next=%2Fdashboard",
        shouldCreateUser: true,
      },
    });
  });

  it("maps provider failures without exposing provider details", async () => {
    mocks.signInWithOtp.mockResolvedValue({
      error: { code: "email_provider_disabled", status: 400 },
    });
    const formData = new FormData();
    formData.set("email", "learner@example.com");

    await expect(requestMagicLink(idleState, formData)).resolves.toEqual({
      email: "learner@example.com",
      fieldError: null,
      message: "We couldn’t send your link just now. Try again.",
      status: "error",
    });
    expect(mocks.consoleError).toHaveBeenCalledWith("Supabase magic-link request failed.", {
      code: "email_provider_disabled",
      status: 400,
    });
  });
});
