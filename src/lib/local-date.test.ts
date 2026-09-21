import { describe, expect, it } from "vitest";

import {
  addIsoLocalDays,
  addIsoLocalMonths,
  isValidIsoLocalDate,
  isoLocalDateAtTimezone,
} from "./local-date";

describe("local date utilities", () => {
  it("gets an injected clock's local date in the specified IANA timezone", () => {
    const now = new Date("2026-03-20T00:30:00.000Z");

    expect(isoLocalDateAtTimezone(now, "UTC")).toBe("2026-03-20");
    expect(isoLocalDateAtTimezone(now, "America/New_York")).toBe("2026-03-19");
  });

  it.each([
    ["2026-02-28", true],
    ["2024-02-29", true],
    ["2026-02-29", false],
    ["2026-02-30", false],
    ["2026-2-28", false],
  ])("validates ISO local dates without correcting %s", (value, expected) => {
    expect(isValidIsoLocalDate(value)).toBe(expected);
  });

  it("offsets dates by calendar days across month and leap-year boundaries", () => {
    expect(addIsoLocalDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addIsoLocalDays("2024-03-01", -1)).toBe("2024-02-29");
  });

  it("offsets dates by calendar months and clamps month-end days", () => {
    expect(addIsoLocalMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addIsoLocalMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addIsoLocalMonths("2026-03-31", -1)).toBe("2026-02-28");
  });

  it("rejects invalid dates for offsets", () => {
    expect(() => addIsoLocalDays("2026-02-30", 1)).toThrow("Invalid ISO local date");
  });
});
