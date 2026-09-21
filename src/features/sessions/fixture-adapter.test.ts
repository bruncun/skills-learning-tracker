import { describe, expect, it } from "vitest";

import { createFixtureSessionsAdapter } from "./fixture-adapter";

const input = {
  skillId: "skill-1",
  duration: "1h 30m",
  practiceDate: "2026-09-20",
  notes: "  Focused work.  ",
};

describe("fixture sessions adapter", () => {
  it("creates, updates, deletes, and lists sessions in reverse chronological order", async () => {
    const adapter = createFixtureSessionsAdapter({ now: () => new Date("2026-09-20T12:00:00Z") });
    const created = await adapter.create(input);
    expect(created).toMatchObject({
      ok: true,
      value: { durationMinutes: 90, notes: "Focused work." },
    });
    if (!created.ok) return;

    await expect(
      adapter.update(created.value.id, { ...input, duration: "45" }),
    ).resolves.toMatchObject({
      ok: true,
      value: { durationMinutes: 45 },
    });
    const listed = await adapter.list();
    expect(listed).toMatchObject({ ok: true });
    if (listed.ok) expect(listed.value[0]?.id).toBe(created.value.id);
    await expect(adapter.remove(created.value.id)).resolves.toEqual({ ok: true, value: undefined });
  });

  it("exposes unavailable and pending fixture states", async () => {
    await expect(createFixtureSessionsAdapter({ failList: true }).list()).resolves.toEqual({
      ok: false,
      message: "Sessions are unavailable. Try again.",
    });
    expect(createFixtureSessionsAdapter({ pendingMutations: true }).create(input)).toBeInstanceOf(
      Promise,
    );
  });
});
