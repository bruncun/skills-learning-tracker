import { describe, expect, it, vi } from "vitest";

import { createSupabaseStreaksAdapter } from "./supabase-adapter";

function clientFor({ overall, skills }: { overall: object; skills: object }) {
  const skillQuery = { select: vi.fn(async () => skills) };
  const overallQuery = {
    select: vi.fn(() => overallQuery),
    maybeSingle: vi.fn(async () => overall),
  };
  return {
    from: vi.fn((table: string) =>
      table === "dashboard_skill_summaries" ? skillQuery : overallQuery,
    ),
  };
}

describe("Supabase streaks adapter", () => {
  it("maps per-skill and overall summaries", async () => {
    const adapter = createSupabaseStreaksAdapter(
      clientFor({
        skills: {
          data: [
            {
              skill_id: "skill-1",
              current_streak: 2,
              longest_streak: 5,
              streak_status: "active",
            },
          ],
          error: null,
        },
        overall: {
          data: { current_streak: 3, longest_streak: 5, streak_status: "active" },
          error: null,
        },
      }) as never,
    );

    await expect(adapter.getDashboardSummary()).resolves.toEqual({
      ok: true,
      value: {
        bySkillId: { "skill-1": { currentDays: 2, longestDays: 5, status: "active" } },
        overall: { currentDays: 3, longestDays: 5, status: "active" },
      },
    });
  });

  it("maps database failures to a recoverable result", async () => {
    const adapter = createSupabaseStreaksAdapter(
      clientFor({
        skills: { data: null, error: { message: "private database detail" } },
        overall: { data: null, error: null },
      }) as never,
    );

    await expect(adapter.getDashboardSummary()).resolves.toEqual({
      ok: false,
      message: "Streaks are unavailable. Try again later.",
    });
  });
});
