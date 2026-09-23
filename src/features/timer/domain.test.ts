import { describe, expect, it } from "vitest";

import {
  durationMinutes,
  elapsedTime,
  formatElapsed,
  pauseTimer,
  resumeTimer,
  type TimerState,
} from "./domain";

describe("session timer", () => {
  it("excludes paused time after a resume", () => {
    const running: TimerState = {
      status: "running",
      skillId: "skill-1",
      elapsedMs: 0,
      startedAt: 1_000,
    };
    const paused = pauseTimer(running, 62_000);
    expect(paused).toEqual({
      status: "paused",
      skillId: "skill-1",
      elapsedMs: 61_000,
      startedAt: null,
    });
    expect(elapsedTime(paused, 200_000)).toBe(61_000);
    expect(elapsedTime(resumeTimer(paused, 200_000), 260_000)).toBe(121_000);
  });

  it("formats elapsed time and rounds the log draft to whole minutes", () => {
    expect(formatElapsed(3_661_999)).toBe("01:01:01");
    expect(durationMinutes(1_000)).toBe(1);
    expect(durationMinutes(89_000)).toBe(1);
    expect(durationMinutes(90_000)).toBe(2);
  });
});
