import { describe, expect, it } from "vitest";

import { normalizeSessionInput, parseDuration, sessionInputSchema } from "./domain";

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
        timezone: "Not/A_Timezone",
      }),
    ).toMatchObject({
      ok: false,
      fieldErrors: {
        skillId: "Select a skill.",
        duration: expect.any(String),
        practiceDate: "Enter a valid practice date.",
        timezone: "Enter a valid IANA timezone.",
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

  it("uses the schema to return normalized values and deterministic field errors", () => {
    expect(
      sessionInputSchema.safeParse({
        skillId: " skill-1 ",
        duration: "1h 30m",
        practiceDate: "2026-09-20",
        notes: " note ",
        timezone: " America/New_York ",
      }),
    ).toMatchObject({
      success: true,
      data: {
        skillId: "skill-1",
        durationMinutes: 90,
        practiceDate: "2026-09-20",
        notes: "note",
        timezone: "America/New_York",
      },
    });

    const result = normalizeSessionInput({
      skillId: "",
      duration: "0",
      practiceDate: "not-a-date",
    });
    expect(result).toMatchObject({ ok: false, message: "Select a skill." });
  });
});
