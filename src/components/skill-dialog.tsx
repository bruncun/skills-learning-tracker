"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useRef, useState } from "react";
import type { Skill, SkillInput } from "@/lib/data";
import { ConfirmButton, Modal, RadioChip, RequiredLabel } from "./ui";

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

/** So skills can be told apart by color without anyone choosing one. */
const leastUsed = (taken: string[]) => {
  const uses = (color: string) => taken.filter((other) => other === color).length;
  return COLORS.map(([color]) => color).reduce((best, color) => (uses(color) < uses(best) ? color : best));
};

export function SkillDialog({
  skill,
  taken = [],
  onSave,
  onDelete,
  onClose,
}: {
  skill?: Skill;
  /** the colors of the other skills */
  taken?: string[];
  onSave: (input: SkillInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(skill?.name ?? "");
  const [color, setColor] = useState(skill?.color ?? leastUsed(taken));
  const [goal, setGoal] = useState<"" | "weekly" | "total">(skill?.goal_type ?? "");
  const [hours, setHours] = useState(String(skill?.goal_hours ?? ""));
  const [tried, setTried] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const hoursInput = useRef<HTMLInputElement>(null);
  const most = goal === "weekly" ? 168 : 99999; // a week has no more
  const validHours = Number(hours) >= 0.5 && Number(hours) <= most;
  const nameError = tried && !name.trim();
  const hoursError = tried && goal !== "" && !validHours;
  const step = goal === "weekly" ? 1 : 10;
  const nudge = (by: number) => setHours(String(Math.min(most, Math.max(0.5, (Number(hours) || 0) + by))));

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
    onSave({
      name: name.trim(),
      color,
      goal_type: goal || null,
      goal_hours: goal ? Math.round(Number(hours) * 10) / 10 : null,
    });
    onClose();
  }

  return (
    <Modal title={skill ? "Edit skill" : "New skill"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <div>
          <RequiredLabel htmlFor="skill-name">What are you learning?</RequiredLabel>
          <input
            ref={nameInput}
            id="skill-name"
            required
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
          <legend className="field-label">Color</legend>
          <div className="grid grid-cols-8">
            {COLORS.map(([value, label]) => (
              <label key={value} className="flex h-11 cursor-pointer items-center justify-center">
                <input type="radio" name="color" className="peer sr-only" checked={color === value} onChange={() => setColor(value)} />
                <span className="sr-only">{label}</span>
                <span
                  aria-hidden
                  style={{ background: value }}
                  className="flex aspect-square w-4/5 max-w-8 forced-color-adjust-none items-center justify-center rounded-full ring-text-primary ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4"
                >
                  {color === value && <Check className="size-4 text-white" strokeWidth={3} />}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="field-label">Goal</legend>
          <div className="grid grid-cols-3 gap-2">
            {GOALS.map(([value, label]) => (
              <RadioChip key={value} name="goal" checked={goal === value} onChange={() => chooseGoal(value)}>{label}</RadioChip>
            ))}
          </div>
          {goal && (
            <div className="rise mt-3 flex items-center gap-2">
              <button type="button" aria-label="Fewer hours" className="btn btn-quiet btn-lg btn-icon" onClick={() => nudge(-step)}>
                <Minus className="size-4" />
              </button>
              <label className="relative flex-1">
                <span className="sr-only">Goal in hours</span>
                <input
                  ref={hoursInput}
                  required
                  inputMode="decimal"
                  value={hours}
                  onChange={(event) => setHours(event.target.value.replace(",", "."))}
                  aria-invalid={hoursError}
                  aria-describedby={hoursError ? "goal-hours-error" : undefined}
                  className="field font-heading pr-28 text-right text-xl font-semibold"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 w-22 -translate-y-1/2 text-sm text-text-secondary">
                  {goal === "weekly" ? "hours a week" : "hours total"}
                </span>
              </label>
              <button type="button" aria-label="More hours" className="btn btn-quiet btn-lg btn-icon" onClick={() => nudge(step)}>
                <Plus className="size-4" />
              </button>
            </div>
          )}
          {hoursError && <p id="goal-hours-error" role="alert" className="mt-2 text-sm text-error">{Number(hours) > most ? `Enter at most ${most} hours.` : "Enter at least 0.5 hours."}</p>}
        </fieldset>

        <div className="flex items-center justify-between gap-3">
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
          <button type="submit" className="btn btn-primary btn-lg flex-1">
            {skill ? "Save changes" : "Add skill"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
