"use client";

import { History, Plus, Timer as TimerIcon } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { Session, Skill } from "@/lib/data";
import type { ActiveTimer } from "./timer";
import { Modal } from "./ui";

/** The main button. It asks the one thing that decides the rest: practicing now, or already done? */
export function NewSession({ timer, onStart, onLog, floating }: { timer?: ActiveTimer; onStart: () => void; onLog: () => void; floating?: boolean }) {
  const choices = [
    timer
      ? { label: "Open timer", hint: `${timer.skill.name} is being timed`, icon: TimerIcon, onSelect: timer.onOpen }
      : { label: "Start timer", hint: "I'm practicing now", icon: TimerIcon, onSelect: onStart },
    { label: "Log past session", hint: "I've already practiced", icon: History, onSelect: onLog },
  ];
  return (
    <DropdownMenu.Root modal={false}>
      {floating ? (
        <DropdownMenu.Trigger aria-label="New session" className="btn btn-primary absolute -top-18 right-4 size-14 rounded-full px-0">
          <Plus className="size-7" strokeWidth={2.5} />
        </DropdownMenu.Trigger>
      ) : (
        <DropdownMenu.Trigger className="btn btn-primary shrink-0">
          <Plus className="size-4" strokeWidth={3} aria-hidden /> New session
        </DropdownMenu.Trigger>
      )}
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="card pop z-50 w-64 p-1.5">
          {choices.map(({ label, hint, icon: Icon, onSelect }) => (
            <DropdownMenu.Item key={label} onSelect={onSelect} className="flex min-h-16 cursor-pointer items-center gap-3 rounded-[0.8125rem] px-3 outline-none data-highlighted:bg-bg-tertiary">
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-subtle text-accent"><Icon className="size-5" /></span>
              <span className="min-w-0">
                <span className="block font-semibold">{label}</span>
                <span className="block truncate text-sm text-text-secondary">{hint}</span>
              </span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** Tapping a skill starts its timer, so there is nothing to confirm. The last practiced comes first. */
export function StartTimerDialog({ skills, sessions, onStart, onClose }: { skills: Skill[]; sessions: Session[]; onStart: (skillId: string) => void; onClose: () => void }) {
  const recent = [...new Set(sessions.map((s) => s.skill_id))];
  const rank = (skill: Skill) => (recent.includes(skill.id) ? recent.indexOf(skill.id) : recent.length);
  return (
    <Modal title="Start timer" onClose={onClose}>
      <ul className="-mx-2 flex flex-col">
        {[...skills].sort((a, b) => rank(a) - rank(b)).map((skill, i) => (
          <li key={skill.id}>
            <button type="button" autoFocus={i === 0} aria-label={`Start a ${skill.name} timer`} onClick={() => onStart(skill.id)} className="group flex min-h-14 w-full items-center gap-3 px-3 text-left hover:bg-bg-tertiary">
              <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: skill.color }} />
              <span className="min-w-0 flex-1 truncate font-semibold">{skill.name}</span>
              <TimerIcon className="size-5 shrink-0 text-text-secondary group-hover:text-accent" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
