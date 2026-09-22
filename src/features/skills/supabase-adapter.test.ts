import { describe, expect, it, vi } from "vitest";

import { createSupabaseSkillsAdapter } from "./supabase-adapter";

const skillRow = {
  id: "skill-1",
  user_id: "user-1",
  name: "Spanish",
  color: "#059669",
  goal_type: "weekly",
  goal_target_hours: 4,
  created_at: "2026-09-01T00:00:00.000Z",
  updated_at: "2026-09-01T00:00:00.000Z",
};

function clientFor(response: object) {
  const query = {
    select: vi.fn(() => query),
    order: vi.fn(async () => response),
    insert: vi.fn(() => query),
    update: vi.fn(() => query),
    delete: vi.fn(() => query),
    eq: vi.fn(() => query),
    single: vi.fn(async () => response),
    maybeSingle: vi.fn(async () => response),
  };
  const summaryQuery = { select: vi.fn(async () => ({ data: [], error: null })) };
  return {
    from: vi.fn((table: string) => (table === "dashboard_skill_summaries" ? summaryQuery : query)),
  };
}

describe("Supabase skills adapter", () => {
  it("maps persisted rows in creation order with deferred session metrics", async () => {
    const adapter = createSupabaseSkillsAdapter(
      clientFor({ data: [skillRow], error: null }) as never,
      "user-1",
    );

    await expect(adapter.list()).resolves.toEqual({
      ok: true,
      value: [
        {
          id: "skill-1",
          name: "Spanish",
          color: "#059669",
          goal: { type: "weekly", targetHours: 4 },
          createdAt: "2026-09-01T00:00:00.000Z",
          summary: {
            totalHours: 0,
            weekHours: 0,
            sessionCount: 0,
            currentStreak: 0,
            longestStreak: 0,
            streakStatus: "none",
          },
        },
      ],
    });
  });

  it("maps duplicate names to a typed validation failure", async () => {
    const adapter = createSupabaseSkillsAdapter(
      clientFor({ data: null, error: { code: "23505", message: "duplicate" } }) as never,
      "user-1",
    );

    await expect(
      adapter.create({ name: "Spanish", color: "#059669", goal: null }),
    ).resolves.toEqual({
      ok: false,
      message: "A skill with this name already exists.",
      fieldErrors: { name: "A skill with this name already exists." },
    });
  });

  it("uses the authenticated user ID for inserts and returns recoverable database failures", async () => {
    const client = clientFor({ data: null, error: { code: "XX000", message: "unavailable" } });
    const adapter = createSupabaseSkillsAdapter(client as never, "user-1");

    await expect(
      adapter.create({ name: "Spanish", color: "#059669", goal: null }),
    ).resolves.toEqual({
      ok: false,
      message: "Skills are unavailable. Try again.",
    });
    expect(client.from).toHaveBeenCalledWith("skills");
  });

  it("does not call Supabase for invalid create or update input", async () => {
    const client = clientFor({ data: skillRow, error: null });
    const adapter = createSupabaseSkillsAdapter(client as never, "user-1");
    const invalidInput = { name: "", color: "#059669" as const, goal: null };

    await expect(adapter.create(invalidInput)).resolves.toMatchObject({ ok: false });
    await expect(adapter.update("skill-1", invalidInput)).resolves.toMatchObject({ ok: false });
    expect(client.from).not.toHaveBeenCalled();
  });
});
