import { describe, expect, it, vi } from "vitest";

import { createSupabaseSessionsAdapter } from "./supabase-adapter";

const sessionRow = {
  id: "session-1",
  user_id: "user-1",
  skill_id: "skill-1",
  duration_minutes: 45,
  practice_date: "2026-09-20",
  notes: null,
  created_at: "2026-09-20T12:00:00.000Z",
  updated_at: "2026-09-20T12:00:00.000Z",
};

function clientFor(response: object) {
  let orderCalls = 0;
  const query = {
    select: vi.fn(() => query),
    order: vi.fn(() => (++orderCalls === 2 ? Promise.resolve(response) : query)),
    insert: vi.fn(() => query),
    update: vi.fn(() => query),
    delete: vi.fn(() => query),
    upsert: vi.fn(async () => ({ error: null })),
    eq: vi.fn(() => query),
    single: vi.fn(async () => response),
    maybeSingle: vi.fn(async () => response),
  };
  return { from: vi.fn(() => query), query };
}

describe("Supabase sessions adapter", () => {
  it("maps rows and orders list queries by practice date then creation time", async () => {
    const client = clientFor({ data: [sessionRow], error: null });
    const adapter = createSupabaseSessionsAdapter(client as never, "user-1");

    await expect(adapter.list()).resolves.toEqual({
      ok: true,
      value: [
        {
          id: "session-1",
          skillId: "skill-1",
          durationMinutes: 45,
          practiceDate: "2026-09-20",
          notes: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
        },
      ],
    });
    expect(client.query.order).toHaveBeenNthCalledWith(1, "practice_date", { ascending: false });
    expect(client.query.order).toHaveBeenNthCalledWith(2, "created_at", { ascending: false });
  });

  it("stores the supplied timezone before inserting the session", async () => {
    const client = clientFor({ data: sessionRow, error: null });
    const adapter = createSupabaseSessionsAdapter(client as never, "user-1");

    await expect(
      adapter.create({
        skillId: "skill-1",
        duration: "45",
        practiceDate: "2026-09-20",
        timezone: "America/New_York",
      }),
    ).resolves.toMatchObject({ ok: true, value: { id: "session-1" } });
    expect(client.from).toHaveBeenNthCalledWith(1, "user_preferences");
    expect(client.query.upsert).toHaveBeenCalledWith(
      { user_id: "user-1", timezone: "America/New_York" },
      { onConflict: "user_id" },
    );
    expect(client.from).toHaveBeenNthCalledWith(2, "practice_sessions");
  });

  it("maps recoverable database errors to safe failures", async () => {
    const adapter = createSupabaseSessionsAdapter(
      clientFor({ data: null, error: { code: "23503" } }) as never,
      "user-1",
    );
    await expect(adapter.create({ ...input(), timezone: undefined })).resolves.toEqual({
      ok: false,
      message: "The selected skill is no longer available. Refresh and try again.",
    });
  });

  it("does not call Supabase for invalid create or update input", async () => {
    const client = clientFor({ data: sessionRow, error: null });
    const adapter = createSupabaseSessionsAdapter(client as never, "user-1");
    const invalidInput = { ...input(), duration: "0" };

    await expect(adapter.create(invalidInput)).resolves.toMatchObject({
      ok: false,
      fieldErrors: { duration: expect.any(String) },
    });
    await expect(adapter.update("session-1", invalidInput)).resolves.toMatchObject({
      ok: false,
      fieldErrors: { duration: expect.any(String) },
    });
    expect(client.from).not.toHaveBeenCalled();
  });
});

function input() {
  return { skillId: "skill-1", duration: "45", practiceDate: "2026-09-20" };
}
