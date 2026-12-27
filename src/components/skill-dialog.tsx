"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useRef, useState } from "react";
import type { Skill, SkillInput } from "@/lib/data";
import { ConfirmButton, FormFooter, Modal } from "./ui";
import { useSave } from "./use-save";

const COLORS = [
  ["#059669", "Emerald"],
  ["#2563EB", "Blue"],
  ["#7C3AED", "Violet"],
  ["#DB2777", "Pink"],
  ["#DC2626", "Red"],
  ["#D97706", "Amber"],
  ["#0D9488", "Teal"],
  ["#4F46E5", "Indigo"],
];

const GOALS = [
  ["", "No goal"],
  ["weekly", "Weekly"],
  ["total", "Total"],
] as const;

export function SkillDialog({
  skill,
  onSave,
  onDelete,
  onClose,
}: {
  skill?: Skill;
  onSave: (input: SkillInput) => Promise<boolean>;
  onDelete?: () => void;
  onClose: (saved?: boolean) => void;
}) {
  const [name, setName] = useState(skill?.name ?? "");
  const [color, setColor] = useState(skill?.color ?? COLORS[0][0]);
  const [goal, setGoal] = useState<"" | "weekly" | "total">(skill?.goal_type ?? "");
  const [hours, setHours] = useState(String(skill?.goal_hours ?? ""));
  const [tried, setTried] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const hoursInput = useRef<HTMLInputElement>(null);
  const { save, saving, failed } = useSave(onSave, onClose);
  const validHours = Number(hours) >= 0.5 && Number(hours) <= 99999;
  const nameError = tried && !name.trim();
  const hoursError = tried && goal !== "" && !validHours;
  const step = goal === "weekly" ? 1 : 10;
  const nudge = (by: number) => setHours(String(Math.min(99999, Math.max(0.5, (Number(hours) || 0) + by))));

  function chooseGoal(next: "" | "weekly" | "total") {
    setGoal(next);
    if (next && !hours) setHours(next === "weekly" ? "5" : "100");
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || (goal && !validHours)) {
      setTried(true);
      (name.trim() ? hoursInput : nameInput).current?.focus();
      return;
    }
    void save({
      name: name.trim(),
      color,
      goal_type: goal || null,
      goal_hours: goal ? Math.round(Number(hours) * 10) / 10 : null,
    });
  }

  return (
    <Modal title={skill ? "Edit skill" : "New skill"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <div>
          <label htmlFor="skill-name" className="mb-2 block text-sm font-semibold">What are you learning?</label>
          <input
            ref={nameInput}
            id="skill-name"
            autoFocus
            autoComplete="off"
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Spanish, guitar, TypeScript…"
            aria-invalid={nameError}
            aria-describedby={nameError ? "skill-name-error" : undefined}
            className="field"
          />
          {nameError && <p id="skill-name-error" role="alert" className="mt-2 text-sm text-error">Give your skill a name.</p>}
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Color</legend>
          <div className="flex flex-wrap justify-between gap-1">
            {COLORS.map(([value, label]) => (
              <label key={value} className="flex size-11 cursor-pointer items-center justify-center">
                <input type="radio" name="color" className="peer sr-only" checked={color === value} onChange={() => setColor(value)} />
                <span className="sr-only">{label}</span>
                <span
                  aria-hidden
                  style={{ background: value }}
                  className="flex size-8 items-center justify-center rounded-full ring-text-primary ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4"
                >
                  {color === value && <Check className="size-4 text-white" strokeWidth={3} />}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Goal</legend>
          <div className="grid grid-cols-3 gap-2">
            {GOALS.map(([value, label]) => (
              <label key={value} className="chip">
                <input type="radio" name="goal" className="sr-only" checked={goal === value} onChange={() => chooseGoal(value)} />
                {label}
              </label>
            ))}
          </div>
          {goal && (
            <div className="rise mt-3 flex items-center gap-2">
              <button type="button" aria-label="Fewer hours" className="btn btn-quiet size-12 px-0" onClick={() => nudge(-step)}>
                <Minus className="size-4" />
              </button>
              <label className="relative flex-1">
                <span className="sr-only">Goal in hours</span>
                <input
                  ref={hoursInput}
                  inputMode="decimal"
                  value={hours}
                  onChange={(event) => setHours(event.target.value.replace(",", "."))}
                  aria-invalid={hoursError}
                  aria-describedby={hoursError ? "goal-hours-error" : undefined}
                  className="field font-heading pr-28 text-right text-xl font-bold"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 w-22 -translate-y-1/2 text-sm text-text-secondary">
                  {goal === "weekly" ? "hours a week" : "hours total"}
                </span>
              </label>
              <button type="button" aria-label="More hours" className="btn btn-quiet size-12 px-0" onClick={() => nudge(step)}>
                <Plus className="size-4" />
              </button>
            </div>
          )}
          {hoursError && <p id="goal-hours-error" role="alert" className="mt-2 text-sm text-error">Enter at least 0.5 hours.</p>}
        </fieldset>

        <FormFooter label={skill ? "Save changes" : "Add skill"} saving={saving} failed={failed}>
          {onDelete && (
            <ConfirmButton
              label="Delete skill"
              title={`Delete ${skill?.name}?`}
              body="This also deletes all of its sessions. It can't be undone."
              onConfirm={() => {
                onDelete();
                onClose();
              }}
            />
          )}
        </FormFooter>
      </form>
    </Modal>
  );
}
