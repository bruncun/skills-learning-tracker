import { describe, expect, it } from "vitest";

import { normalizeSessionInput, parseDuration } from "./domain";

describe("session domain", () => {
  it.each([
    ["45", 45],
    ["1h 30m", 90],
    ["1.5", 90],
  ])("parses %s", (value, durationMinutes) => {
    expect(parseDuration(value)).toMatchObject({ ok: true, durationMinutes });
  });

  it("flags a duration above eight hours without rejecting it", () => {
    expect(parseDuration("8.5")).toEqual({
      ok: true,
      durationMinutes: 510,
      warning: "This session is longer than eight hours.",
    });
  });

  it("normalizes blank notes and reports invalid fields", () => {
    expect(
      normalizeSessionInput({
        skillId: " ",
        duration: "0",
        practiceDate: "2026-02-30",
        notes: " ",
      }),
    ).toMatchObject({
      ok: false,
      fieldErrors: {
        skillId: "Select a skill.",
        duration: expect.any(String),
        practiceDate: "Enter a valid practice date.",
      },
    });

    expect(
      normalizeSessionInput({
        skillId: "skill-1",
        duration: "45",
        practiceDate: "2026-09-20",
        notes: "  ",
      }),
    ).toMatchObject({ ok: true, value: { notes: null, durationMinutes: 45 } });
  });

  it("does not accept or normalize a timezone", () => {
    const input = {
      skillId: "skill-1",
      duration: "45",
      practiceDate: "2026-09-20",
      timezone: "America/New_York",
    };
    const normalized = normalizeSessionInput(input);
    expect(normalized).toMatchObject({
      ok: true,
      value: { skillId: "skill-1", durationMinutes: 45, practiceDate: "2026-09-20", notes: null },
    });
    if (normalized.ok) expect(normalized.value).not.toHaveProperty("timezone");
  });
});
