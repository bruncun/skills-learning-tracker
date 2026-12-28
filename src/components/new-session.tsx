"use client";

import { History, Plus, Timer as TimerIcon } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { Session, Skill } from "@/lib/data";
import { moveInRows } from "@/lib/focus";
import type { ActiveTimer } from "./timer";
import { Dot } from "./parts";
import { MenuContent, Modal } from "./ui";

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
        <DropdownMenu.Trigger aria-label="New session" className="shrink-0 rounded-full">
          <span className="btn btn-primary btn-pill size-16 px-0"><Plus className="size-7" /></span>
        </DropdownMenu.Trigger>
      ) : (
        <DropdownMenu.Trigger className="shrink-0 rounded-full">
          <span className="btn btn-primary btn-pill"><Plus className="size-4" aria-hidden /> New session</span>
        </DropdownMenu.Trigger>
      )}
      <MenuContent>
        {choices.map(({ label, icon: Icon, onSelect }) => (
          <DropdownMenu.Item key={label} onSelect={onSelect} className="menu-item gap-2.5 font-medium">
            <Icon className="size-4 text-accent" aria-hidden /> {label}
          </DropdownMenu.Item>
        ))}
      </MenuContent>
    </DropdownMenu.Root>
  );
}

/**
 * Tapping a skill starts its timer, so there is nothing to confirm. The last practiced comes first.
 * One row is lit at a time, as in a menu: pointing at a row focuses it, and arrow keys move between rows.
 */
export function StartTimerDialog({ skills, sessions, onStart, onClose }: { skills: Skill[]; sessions: Session[]; onStart: (skillId: string) => void; onClose: () => void }) {
  const recent = [...new Set(sessions.map((s) => s.skill_id))];
  const rank = (skill: Skill) => (recent.includes(skill.id) ? recent.indexOf(skill.id) : recent.length);

  return (
    <Modal title="Start timer" onClose={onClose}>
      <ul data-rows onKeyDown={moveInRows} className="-mx-3 flex flex-col">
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
              className="group flex min-h-14 w-full items-center gap-3 px-3 text-left outline-2 outline-transparent focus:bg-rest"
            >
              <Dot color={skill.color} />
              <span className="min-w-0 flex-1 truncate font-medium">{skill.name}</span>
              <TimerIcon className="size-5 shrink-0 text-text-secondary group-focus:text-accent" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
