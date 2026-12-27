import { useMemo, useSyncExternalStore } from "react";
import { toDay } from "./dates";

// One practice timer per browser. It is stored as timestamps rather than a running
// count, so it survives a reload, a closed browser and a sleeping laptop.
const KEY = "skilltrack:timer";

export type Timer = {
  skillId: string;
  /** The day it was started: practice that runs past midnight counts for that day. */
  day: string;
  /** Milliseconds from earlier stretches, before the last pause. */
  banked: number;
  /** When the current stretch began, or null while paused. */
  since: number | null;
};

export const startTimer = (skillId: string, now = Date.now()): Timer => ({ skillId, day: toDay(new Date(now)), banked: 0, since: now });
// a clock that was set back must not take practice away
export const elapsed = (timer: Timer, now = Date.now()) => timer.banked + (timer.since === null ? 0 : Math.max(0, now - timer.since));
export const pauseTimer = (timer: Timer, now = Date.now()): Timer => ({ ...timer, banked: elapsed(timer, now), since: null });
export const resumeTimer = (timer: Timer, now = Date.now()): Timer => (timer.since === null ? { ...timer, since: now } : timer);

/** Whole minutes for the log form, inside the range a session accepts. */
export const timerMinutes = (timer: Timer, now = Date.now()) => Math.min(1440, Math.max(1, Math.round(elapsed(timer, now) / 60000)));

/** 754 → "12:34", 3754 → "1:02:34" */
export function clock(seconds: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const rest = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
}

export function parseTimer(text: string | null): Timer | null {
  try {
    const value = JSON.parse(text ?? "null");
    const valid =
      typeof value?.skillId === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(value.day) &&
      Number.isFinite(value.banked) &&
      (value.since === null || Number.isFinite(value.since));
    return valid ? value : null;
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
let memory: string | null = null; // keeps the timer going when storage is unavailable

function readText() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return memory;
  }
}

export function setTimer(timer: Timer | null) {
  memory = timer && JSON.stringify(timer);
  try {
    if (memory) localStorage.setItem(KEY, memory);
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((notify) => notify());
}

/** Ends this timer, unless another one was started since. */
export function endTimer(timer: Timer) {
  if (readText() === JSON.stringify(timer)) setTimer(null);
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify); // other tabs
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

export function useTimer() {
  const text = useSyncExternalStore(subscribe, readText, () => null);
  return useMemo(() => parseTimer(text), [text]);
}

function everyTick(notify: () => void) {
  const id = setInterval(notify, 250);
  return () => clearInterval(id);
}

/** Whole seconds on the timer. Re-renders once a second, and only where it is used. */
export function useSeconds(timer: Timer) {
  return useSyncExternalStore(everyTick, () => Math.floor(elapsed(timer) / 1000), () => 0);
}
