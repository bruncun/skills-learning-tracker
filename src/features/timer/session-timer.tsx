"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { Button, SelectField } from "@/components/ui";
import type { Skill } from "@/features/skills/domain";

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
  start: (skillId: string) => void;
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
    if (state.status !== "running") return;
    const warnOnClose = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnOnClose);
    return () => window.removeEventListener("beforeunload", warnOnClose);
  }, [state.status]);

  const start = (skillId: string) => {
    if (state.status !== "idle" || !skillId) return;
    const startedAt = performance.now();
    setNow(startedAt);
    setDraft(null);
    setState({ status: "running", skillId, elapsedMs: 0, startedAt });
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
      skillId: state.skillId,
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

export function TimerIndicator() {
  const { state, elapsedMs } = useSessionTimer();
  if (state.status === "idle") return null;
  return (
    <a
      className="rounded-[var(--radius-md)] bg-[var(--color-accent-subtle)] px-3 py-2 text-sm font-semibold text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
      href="#session-timer"
    >
      <span className="hidden sm:inline">{state.status === "paused" ? "Paused" : "Timer"} · </span>
      <span aria-label={`${state.status} timer, ${formatElapsed(elapsedMs)}`}>
        {formatElapsed(elapsedMs)}
      </span>
    </a>
  );
}

export function SessionTimer({ skills }: Readonly<{ skills: Skill[] }>) {
  const { state, elapsedMs, start, pause, resume, stop } = useSessionTimer();
  const [skillId, setSkillId] = useState("");
  const selectedSkillId = skills.some((skill) => skill.id === skillId)
    ? skillId
    : (skills[0]?.id ?? "");
  const activeSkill = skills.find((skill) => skill.id === state.skillId);

  return (
    <section
      aria-labelledby="session-timer-title"
      className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]"
      id="session-timer"
    >
      <h2
        className="font-[family-name:var(--font-heading)] text-xl font-semibold"
        id="session-timer-title"
      >
        Practice timer
      </h2>
      <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
        Track practice time, then review it before you save a session.
      </p>
      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 sm:w-64">
          {state.status === "idle" ? (
            <SelectField
              disabled={skills.length === 0}
              id="timer-skill"
              label="Skill to practise"
              value={selectedSkillId}
              onChange={(event) => setSkillId(event.target.value)}
            >
              {skills.length === 0 ? <option value="">Add a skill to start</option> : null}
              {skills.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name}
                </option>
              ))}
            </SelectField>
          ) : (
            <p className="font-medium text-[var(--color-text-primary)]">
              {activeSkill?.name ?? "Selected skill"}
            </p>
          )}
        </div>
        <div className="sm:text-right">
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">
            {state.status === "running"
              ? "Running"
              : state.status === "paused"
                ? "Paused"
                : "Ready"}
          </p>
          <output
            aria-label={`Elapsed time ${formatElapsed(elapsedMs)}`}
            className="block font-[family-name:var(--font-heading)] text-4xl font-bold tabular-nums text-[var(--color-text-primary)]"
          >
            {formatElapsed(elapsedMs)}
          </output>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        {state.status === "idle" ? (
          <Button disabled={!selectedSkillId} onClick={() => start(selectedSkillId)}>
            Start timer
          </Button>
        ) : (
          <>
            {state.status === "running" ? (
              <Button aria-pressed={false} variant="secondary" onClick={pause}>
                Pause
              </Button>
            ) : (
              <Button aria-pressed={true} variant="secondary" onClick={resume}>
                Resume
              </Button>
            )}
            <Button onClick={stop}>Stop and log</Button>
          </>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {state.status === "running"
          ? "Timer running"
          : state.status === "paused"
            ? "Timer paused"
            : "Timer ready"}
      </p>
    </section>
  );
}
