"use client";

import { Pause, Play, Trash2 } from "lucide-react";
import { useEffect } from "react";
import type { Skill } from "@/lib/data";
import { friendlyDay } from "@/lib/format";
import { clock, pauseTimer, resumeTimer, setTimer, type Timer, useSeconds } from "@/lib/timer";
import { ConfirmButton, Modal } from "./ui";

export type ActiveTimer = { timer: Timer; skill: Skill; onOpen: () => void; onFinish: () => void };

const toggle = (timer: Timer) => setTimer(timer.since === null ? resumeTimer(timer) : pauseTimer(timer));

/** Puts the time in the browser tab, so a glance is enough while the app is in the background. */
export function TimerTitle({ timer, skill }: { timer: Timer; skill: Skill }) {
  const seconds = useSeconds(timer);
  useEffect(() => {
    const title = document.title;
    return () => {
      document.title = title;
    };
  }, []);
  useEffect(() => {
    document.title = `${timer.since === null ? "Paused " : ""}${clock(seconds)} · ${skill.name}`;
  }, [timer, seconds, skill.name]);
  return null;
}

function DiscardTimer({ timer, skill, icon, onDiscard }: { timer: Timer; skill: Skill; icon?: React.ReactNode; onDiscard?: () => void }) {
  const seconds = useSeconds(timer);
  return (
    <ConfirmButton
      icon={icon}
      label="Discard"
      title="Discard this timer?"
      body={`${clock(seconds)} of ${skill.name} won't be logged.`}
      onConfirm={() => {
        setTimer(null);
        onDiscard?.();
      }}
    />
  );
}

/** The running timer, always in view: in the top bar on desktop, above the navigation on phones. */
export function TimerBar({ timer, skill, onOpen, onFinish, className = "" }: ActiveTimer & { className?: string }) {
  const seconds = useSeconds(timer);
  const paused = timer.since === null;
  return (
    <div role="group" aria-label={`${skill.name} timer, ${paused ? "paused" : "running"}`} className={`fade flex min-w-0 items-center rounded-full border border-border bg-surface shadow-md ${className}`}>
      <button type="button" onClick={onOpen} aria-label={`Open the ${skill.name} timer`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full pr-2 pl-4 text-left -outline-offset-2">
        <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${paused ? "opacity-40" : "motion-safe:animate-pulse"}`} style={{ background: skill.color }} />
        <span className="max-w-32 truncate text-sm font-medium">{skill.name}</span>
        <span role="timer" className={`font-heading ml-auto font-bold tabular-nums ${paused ? "text-text-secondary" : ""}`}>{clock(seconds)}</span>
      </button>
      <button type="button" onClick={() => toggle(timer)} aria-label={paused ? "Resume timer" : "Pause timer"} className="flex size-11 shrink-0 items-center justify-center rounded-full text-text-secondary -outline-offset-2 hover:bg-bg-tertiary">
        {paused ? <Play className="size-4 fill-current" /> : <Pause className="size-4 fill-current" />}
      </button>
      <DiscardTimer timer={timer} skill={skill} icon={<Trash2 className="size-4" />} />
      <button type="button" onClick={onFinish} aria-label="Finish and log" className="flex min-h-11 shrink-0 items-center rounded-full pr-4 pl-2.5 text-sm font-semibold text-accent -outline-offset-2 hover:bg-bg-tertiary">
        Finish
      </button>
    </div>
  );
}

export function TimerDialog({ timer, skill, today, onFinish, onClose }: { timer: Timer; skill: Skill; today: string; onFinish: () => void; onClose: () => void }) {
  const seconds = useSeconds(timer);
  const paused = timer.since === null;
  return (
    <Modal title="Practice timer" onClose={onClose}>
      <div className="flex flex-col items-center gap-1 pb-8 text-center">
        <p className="flex max-w-full items-center gap-2 font-semibold">
          <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: skill.color }} />
          <span className="truncate">{skill.name}</span>
        </p>
        <p role="timer" className={`font-heading text-7xl font-bold tabular-nums ${paused ? "text-text-secondary" : ""}`}>{clock(seconds)}</p>
        <p className="text-sm text-text-secondary">
          {paused ? "Paused" : "Running. You can close this, it keeps going."}
          {timer.day !== today && ` Started ${friendlyDay(timer.day, today).toLowerCase()}.`}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn btn-quiet min-h-12" onClick={() => toggle(timer)}>
          {paused ? <Play className="size-4 fill-current" aria-hidden /> : <Pause className="size-4 fill-current" aria-hidden />}
          {paused ? "Resume" : "Pause"}
        </button>
        <button type="button" className="btn btn-primary min-h-12" onClick={onFinish}>Finish and log</button>
      </div>
      <div className="mt-3 flex justify-center">
        <DiscardTimer timer={timer} skill={skill} onDiscard={onClose} />
      </div>
    </Modal>
  );
}
