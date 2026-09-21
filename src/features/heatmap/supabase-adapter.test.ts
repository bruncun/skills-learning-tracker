import { describe, expect, it, vi } from "vitest";

import { createSupabaseHeatmapAdapter } from "./supabase-adapter";

function clientFor(result: object) {
  const bounded = { ...result, eq: vi.fn(async () => result) };
  const request = {
    gte: vi.fn(() => request),
    lte: vi.fn(() => bounded),
    select: vi.fn(() => request),
  };
  return { bounded, from: vi.fn(() => request), request };
}

describe("Supabase heatmap adapter", () => {
  it("maps activity with inclusive dates and an optional skill filter", async () => {
    const client = clientFor({
      data: [
        {
          practice_date: "2026-03-12",
          skill_id: "skill-1",
          skill_name: "Spanish",
          skill_color: "#059669",
          total_minutes: 45,
          session_count: 2,
        },
      ],
      error: null,
    });
    const adapter = createSupabaseHeatmapAdapter(client as never);

    await expect(
      adapter.listActivity({ startDate: "2026-03-01", endDate: "2026-03-31", skillId: "skill-1" }),
    ).resolves.toEqual({
      ok: true,
      value: [
        {
          date: "2026-03-12",
          skill: { id: "skill-1", name: "Spanish", color: "#059669" },
          totalMinutes: 45,
          sessionCount: 2,
        },
      ],
    });
    expect(client.from).toHaveBeenCalledWith("heatmap_daily_skill_activity");
    expect(client.request.gte).toHaveBeenCalledWith("practice_date", "2026-03-01");
    expect(client.request.lte).toHaveBeenCalledWith("practice_date", "2026-03-31");
    expect(client.bounded.eq).toHaveBeenCalledWith("skill_id", "skill-1");
  });

  it("returns a typed successful empty result without a skill filter", async () => {
    const client = clientFor({ data: [], error: null });

    await expect(
      createSupabaseHeatmapAdapter(client as never).listActivity({
        startDate: "2026-03-01",
        endDate: "2026-03-31",
      }),
    ).resolves.toEqual({ ok: true, value: [] });
    expect(client.bounded.eq).not.toHaveBeenCalled();
  });

  it("maps database failures to a recoverable result", async () => {
    const client = clientFor({ data: null, error: { message: "private database detail" } });

    await expect(
      createSupabaseHeatmapAdapter(client as never).listActivity({
        startDate: "2026-03-01",
        endDate: "2026-03-31",
      }),
    ).resolves.toEqual({ ok: false, message: "Heatmap activity is unavailable. Try again later." });
  });
});
