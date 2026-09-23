"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, Square, Timer } from "lucide-react";

import {
  durationMinutes,
  elapsedTime,
  formatElapsed,
  idleTimer,
  pauseTimer,
  resumeTimer,
  type TimerDraft,
  type TimerState,
} from "./domain";

type TimerContextValue = {
  state: TimerState;
  elapsedMs: number;
  draft: TimerDraft | null;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
};

const TimerContext = createContext<TimerContextValue | null>(null);

export function useSessionTimer(): TimerContextValue {
  const value = useContext(TimerContext);
  if (!value) throw new Error("SessionTimerProvider is required.");
  return value;
}

export function SessionTimerProvider({
  children,
  initialState = idleTimer,
}: Readonly<{ children: ReactNode; initialState?: TimerState }>) {
  const [state, setState] = useState<TimerState>(initialState);
  const [now, setNow] = useState(() => performance.now());
  const [draft, setDraft] = useState<TimerDraft | null>(null);
  const draftId = useRef(0);

  useEffect(() => {
    if (state.status !== "running") return;
    const update = () => setNow(performance.now());
    const interval = window.setInterval(update, 250);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, [state.status]);

  useEffect(() => {
    if (state.status === "idle") return;
    const warnOnClose = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnOnClose);
    return () => window.removeEventListener("beforeunload", warnOnClose);
  }, [state.status]);

  const start = () => {
    if (state.status !== "idle") return;
    const startedAt = performance.now();
    setNow(startedAt);
    setDraft(null);
    setState({ status: "running", elapsedMs: 0, startedAt });
  };
  const pause = () => {
    const pausedAt = performance.now();
    setNow(pausedAt);
    setState((current) => pauseTimer(current, pausedAt));
  };
  const resume = () => {
    const resumedAt = performance.now();
    setNow(resumedAt);
    setState((current) => resumeTimer(current, resumedAt));
  };
  const stop = () => {
    if (state.status === "idle") return;
    const stoppedAt = performance.now();
    draftId.current += 1;
    setDraft({
      id: draftId.current,
      duration: String(durationMinutes(elapsedTime(state, stoppedAt))),
    });
    setState(idleTimer);
  };

  return (
    <TimerContext.Provider
      value={{ state, elapsedMs: elapsedTime(state, now), draft, start, pause, resume, stop }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function TimerWidget() {
  const { state, elapsedMs, start, pause, resume, stop } = useSessionTimer();

  return (
    <div
      aria-label="Practice timer"
      className={`flex h-12 w-full items-center rounded-full border p-0.5 text-[var(--color-text-primary)] ${
        state.status === "running"
          ? "border-[var(--color-accent)] bg-[var(--color-accent-subtle)]"
          : "border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)]"
      }`}
      role="group"
    >
      {state.status === "idle" ? (
        <button
          className="flex h-full w-full items-center justify-center gap-2 rounded-full font-semibold hover:bg-[var(--color-bg-tertiary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
          onClick={start}
          type="button"
        >
          <Timer aria-hidden="true" className="size-5" />
          Start timer
        </button>
      ) : (
        <>
          <output
            aria-label={`Elapsed time ${formatElapsed(elapsedMs)}`}
            className="min-w-0 flex-1 text-center font-semibold tabular-nums"
            role="timer"
          >
            {formatElapsed(elapsedMs)}
          </output>
          <button
            aria-label={state.status === "running" ? "Pause timer" : "Resume timer"}
            className="grid size-11 shrink-0 place-items-center rounded-full text-[var(--color-text-primary)] hover:bg-[var(--color-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
            onClick={state.status === "running" ? pause : resume}
            type="button"
          >
            {state.status === "running" ? (
              <Pause aria-hidden="true" className="size-5" />
            ) : (
              <Play aria-hidden="true" className="size-5" />
            )}
          </button>
          <button
            aria-label="Stop timer and log session"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--color-accent)] text-[#001b13] hover:bg-[var(--color-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
            onClick={stop}
            type="button"
          >
            <Square aria-hidden="true" className="size-4 fill-current" />
          </button>
        </>
      )}
      <p aria-live="polite" className="sr-only">
        {state.status === "running"
          ? "Timer running"
          : state.status === "paused"
            ? "Timer paused"
            : "Timer ready"}
      </p>
    </div>
  );
}
