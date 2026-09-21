import { describe, expect, it } from "vitest";

import type { Session } from "./domain";
import { recentSessions } from "./sessions-view";

const session = (id: string, practiceDate: string, createdAt: string): Session => ({
  createdAt,
  durationMinutes: 30,
  id,
  notes: null,
  practiceDate,
  skillId: "skill-1",
  updatedAt: createdAt,
});

describe("recentSessions", () => {
  it("orders by practice date and creation time, then returns five entries", () => {
    const sessions = [
      session("one", "2026-03-17", "2026-03-17T10:00:00Z"),
      session("two", "2026-03-19", "2026-03-19T09:00:00Z"),
      session("three", "2026-03-19", "2026-03-19T12:00:00Z"),
      session("four", "2026-03-18", "2026-03-18T10:00:00Z"),
      session("five", "2026-03-16", "2026-03-16T10:00:00Z"),
      session("six", "2026-03-15", "2026-03-15T10:00:00Z"),
    ];

    expect(recentSessions(sessions).map((item) => item.id)).toEqual([
      "three",
      "two",
      "four",
      "one",
      "five",
    ]);
  });
});
