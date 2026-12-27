"use client";

import { History, Plus, Timer as TimerIcon } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useRef } from "react";
import type { Session, Skill } from "@/lib/data";
import type { ActiveTimer } from "./timer";
import { Modal } from "./ui";

/** The main button. It asks the one thing that decides the rest: practicing now, or already done? */
export function NewSession({ timer, onStart, onLog, floating }: { timer?: ActiveTimer; onStart: () => void; onLog: () => void; floating?: boolean }) {
  const choices = [
    timer
      ? { label: "Open timer", icon: TimerIcon, onSelect: timer.onOpen }
      : { label: "Start timer", icon: TimerIcon, onSelect: onStart },
    { label: "Log past session", icon: History, onSelect: onLog },
  ];
  return (
    <DropdownMenu.Root modal={false}>
      {floating ? (
        <DropdownMenu.Trigger aria-label="New session" className="absolute -top-18 right-4 rounded-full">
          <span className="btn btn-primary size-14 rounded-full px-0"><Plus className="size-7" strokeWidth={2.5} /></span>
        </DropdownMenu.Trigger>
      ) : (
        <DropdownMenu.Trigger className="shrink-0">
          <span className="btn btn-primary"><Plus className="size-4" strokeWidth={3} aria-hidden /> New session</span>
        </DropdownMenu.Trigger>
      )}
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="card pop z-50 min-w-48 p-1.5">
          {choices.map(({ label, icon: Icon, onSelect }) => (
            <DropdownMenu.Item key={label} onSelect={onSelect} className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm font-medium outline-none data-highlighted:bg-bg-tertiary">
              <Icon className="size-4 text-accent" aria-hidden /> {label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/**
 * Tapping a skill starts its timer, so there is nothing to confirm. The last practiced comes first.
 * One row is lit at a time, as in a menu: pointing at a row focuses it, and arrow keys move between rows.
 */
export function StartTimerDialog({ skills, sessions, onStart, onClose }: { skills: Skill[]; sessions: Session[]; onStart: (skillId: string) => void; onClose: () => void }) {
  const list = useRef<HTMLUListElement>(null);
  const recent = [...new Set(sessions.map((s) => s.skill_id))];
  const rank = (skill: Skill) => (recent.includes(skill.id) ? recent.indexOf(skill.id) : recent.length);

  function move(event: React.KeyboardEvent) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step || !list.current) return;
    event.preventDefault();
    const rows = [...list.current.querySelectorAll("button")];
    rows[rows.indexOf(document.activeElement as HTMLButtonElement) + step]?.focus();
  }

  return (
    <Modal title="Start timer" onClose={onClose}>
      <ul ref={list} onKeyDown={move} className="-mx-3 flex flex-col">
        {[...skills].sort((a, b) => rank(a) - rank(b)).map((skill, i) => (
          <li key={skill.id}>
            <button
              type="button"
              autoFocus={i === 0}
              aria-label={`Start a ${skill.name} timer`}
              onClick={() => onStart(skill.id)}
              onPointerMove={(event) => {
                if (event.pointerType === "mouse" && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
              }}
              className="group flex min-h-14 w-full items-center gap-3 px-3 text-left outline-2 outline-transparent focus:bg-bg-tertiary"
            >
              <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: skill.color }} />
              <span className="min-w-0 flex-1 truncate font-semibold">{skill.name}</span>
              <TimerIcon className="size-5 shrink-0 text-text-secondary group-focus:text-accent" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
