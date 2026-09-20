import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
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
    mocks.headers.mockResolvedValue(new Headers({ origin: "https://skilltrack.test" }));
    mocks.signInWithOtp.mockReset();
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

  it("uses the forwarded Vercel preview host for the callback", async () => {
    mocks.headers.mockResolvedValue(
      new Headers({
        origin: "https://skills.example.com",
        "x-forwarded-host": "skills-git-pr-34-team.vercel.app",
        "x-forwarded-proto": "https",
      }),
    );
    mocks.signInWithOtp.mockResolvedValue({ error: null });
    const formData = new FormData();
    formData.set("email", "learner@example.com");

    await requestMagicLink(idleState, formData);

    expect(mocks.signInWithOtp).toHaveBeenCalledWith({
      email: "learner@example.com",
      options: {
        emailRedirectTo: "https://skills-git-pr-34-team.vercel.app/auth/callback?next=%2Fdashboard",
        shouldCreateUser: true,
      },
    });
  });

  it("maps provider failures without exposing provider details", async () => {
    mocks.signInWithOtp.mockResolvedValue({ error: new Error("Account disabled") });
    const formData = new FormData();
    formData.set("email", "learner@example.com");

    await expect(requestMagicLink(idleState, formData)).resolves.toEqual({
      email: "learner@example.com",
      fieldError: null,
      message: "We couldn’t send your link just now. Try again.",
      status: "error",
    });
  });
});
