"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, Square, Timer } from "lucide-react";

import { Button } from "@/components/ui";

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
    <div aria-label="Practice timer" className="shrink-0" role="group">
      {state.status === "idle" ? (
        <Button
          className="!min-h-9 gap-2 !px-3 !text-sm hover:!bg-[var(--color-bg-tertiary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
          onClick={start}
          variant="secondary"
        >
          <Timer aria-hidden="true" className="size-4" />
          Start timer
        </Button>
      ) : (
        <div className="flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] ring-1 ring-inset ring-[var(--color-border)]">
          <output
            aria-label={`Elapsed time ${formatElapsed(elapsedMs)}`}
            className="px-3 font-[family-name:var(--font-heading)] text-sm font-semibold tabular-nums text-[var(--color-text-primary)]"
            role="timer"
          >
            {formatElapsed(elapsedMs)}
          </output>
          <div className="flex items-center gap-1.5 pr-3">
            <Button
              aria-label={state.status === "running" ? "Pause timer" : "Resume timer"}
              className="!h-7 !min-h-7 !w-7 !px-0 hover:!bg-[var(--color-bg-tertiary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
              onClick={state.status === "running" ? pause : resume}
              size="compact"
              variant="ghost"
            >
              {state.status === "running" ? (
                <Pause aria-hidden="true" className="size-4" />
              ) : (
                <Play aria-hidden="true" className="size-4" />
              )}
            </Button>
            <Button
              aria-label="Stop timer and log session"
              className="!h-7 !min-h-7 !w-7 !px-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
              onClick={stop}
              size="compact"
            >
              <Square aria-hidden="true" className="size-3 fill-current" />
            </Button>
          </div>
        </div>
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
