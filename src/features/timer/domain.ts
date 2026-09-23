export type TimerState =
  | { status: "idle"; elapsedMs: 0; startedAt: null }
  | { status: "running"; elapsedMs: number; startedAt: number }
  | { status: "paused"; elapsedMs: number; startedAt: null };

export type TimerDraft = { id: number; duration: string };

export const idleTimer: TimerState = {
  status: "idle",
  elapsedMs: 0,
  startedAt: null,
};

export function elapsedTime(state: TimerState, now: number): number {
  return state.status === "running"
    ? state.elapsedMs + Math.max(0, now - state.startedAt)
    : state.elapsedMs;
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  return state.status === "running"
    ? {
        status: "paused",
        elapsedMs: elapsedTime(state, now),
        startedAt: null,
      }
    : state;
}

export function resumeTimer(state: TimerState, now: number): TimerState {
  return state.status === "paused" ? { ...state, status: "running", startedAt: now } : state;
}

export function durationMinutes(elapsedMs: number): number {
  return Math.max(1, Math.round(elapsedMs / 60_000));
}

export function formatElapsed(elapsedMs: number): string {
  const totalSeconds = Math.floor(elapsedMs / 1_000);
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  const parts = hours ? [hours, minutes, seconds] : [minutes, seconds];
  return parts.map((value) => String(value).padStart(2, "0")).join(":");
}
