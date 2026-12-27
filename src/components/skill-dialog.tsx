"use client";

import type { Skill, SkillInput } from "@/lib/data";
import { Dialog, fieldClass, primaryButton } from "./dialog";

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

export function SkillDialog({
  skill,
  onSave,
  onDelete,
  onClose,
}: {
  skill?: Skill;
  onSave: (input: SkillInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    if (!name) return;
    const type = String(data.get("goalType")) as "" | "weekly" | "total";
    const hours = Number(data.get("goalHours"));
    const hasGoal = type !== "" && hours > 0;
    onSave({
      name,
      color: String(data.get("color")),
      goal_type: hasGoal ? type : null,
      goal_hours: hasGoal ? hours : null,
    });
    onClose();
  }

  return (
    <Dialog title={skill ? "Edit skill" : "Add a skill"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Name
          <input name="name" required maxLength={60} autoFocus defaultValue={skill?.name} className={fieldClass} />
        </label>
        <fieldset className="flex flex-wrap gap-1">
          <legend className="mb-1 text-sm font-medium">Color</legend>
          {COLORS.map(([value, label]) => (
            <label key={value} className="flex size-11 cursor-pointer items-center justify-center">
              <input
                type="radio"
                name="color"
                value={value}
                defaultChecked={value === (skill?.color ?? COLORS[0][0])}
                className="peer sr-only"
              />
              <span className="sr-only">{label}</span>
              <span
                aria-hidden
                style={{ background: value }}
                className="size-8 rounded-full ring-text-primary ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-focus-visible:outline-2"
              />
            </label>
          ))}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Goal
            <select name="goalType" defaultValue={skill?.goal_type ?? ""} className={fieldClass}>
              <option value="">No goal</option>
              <option value="weekly">Hours per week</option>
              <option value="total">Total hours</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Hours
            <input
              name="goalHours"
              type="number"
              min="0.5"
              max="99999"
              step="0.5"
              defaultValue={skill?.goal_hours ?? ""}
              className={fieldClass}
            />
          </label>
        </div>
        <div className="flex items-center justify-between gap-2">
          {onDelete ? (
            <button
              type="button"
              className="min-h-11 text-error underline"
              onClick={() => {
                if (!window.confirm(`Delete "${skill?.name}" and all of its sessions? This can't be undone.`)) return;
                onDelete();
                onClose();
              }}
            >
              Delete skill
            </button>
          ) : (
            <span />
          )}
          <button type="submit" className={primaryButton}>
            {skill ? "Save changes" : "Add skill"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
