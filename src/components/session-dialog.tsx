"use client";

import { useState } from "react";
import type { Session, SessionInput, Skill } from "@/lib/data";
import { toDay } from "@/lib/dates";
import { formatDuration, parseDuration } from "@/lib/duration";
import { Dialog, fieldClass, primaryButton, quietButton } from "./dialog";

const PRESETS = [15, 30, 45, 60];

export function SessionDialog({
  skills,
  session,
  defaultSkillId,
  onSave,
  onDelete,
  onClose,
}: {
  skills: Skill[];
  session?: Session;
  defaultSkillId?: string;
  onSave: (input: SessionInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const today = toDay(new Date());
  const [duration, setDuration] = useState(session ? String(session.duration_minutes) : "");
  const [error, setError] = useState("");
  const minutes = parseDuration(duration);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const day = String(data.get("day"));
    if (!minutes) return setError('Enter a duration such as "45", "1h 30m" or "1.5" (hours), up to 24 hours.');
    if (day > today) return setError("The date can't be in the future.");
    onSave({
      skill_id: String(data.get("skill")),
      duration_minutes: minutes,
      practiced_on: day,
      notes: String(data.get("notes")).trim() || null,
    });
    onClose();
  }

  return (
    <Dialog title={session ? "Edit session" : "Log a session"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Skill
          <select name="skill" defaultValue={session?.skill_id ?? defaultSkillId ?? skills[0]?.id} className={fieldClass}>
            {skills.map((skill) => (
              <option key={skill.id} value={skill.id}>
                {skill.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Duration
            <input
              autoFocus
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              placeholder="45, 1h 30m or 1.5"
              className={fieldClass}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button key={preset} type="button" onClick={() => setDuration(String(preset))} className={quietButton}>
                {formatDuration(preset)}
              </button>
            ))}
          </div>
          <p role="status" className="text-sm text-text-secondary empty:hidden">
            {minutes ? `${formatDuration(minutes)}${minutes > 480 ? ". That's over 8 hours, is it right?" : ""}` : ""}
          </p>
        </div>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Date
          <input type="date" name="day" max={today} defaultValue={session?.practiced_on ?? today} required className={fieldClass} />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Notes (optional)
          <textarea name="notes" rows={3} maxLength={5000} defaultValue={session?.notes ?? ""} className={`${fieldClass} py-2`} />
        </label>

        <p role="alert" className="text-sm text-error empty:hidden">{error}</p>
        <div className="flex items-center justify-between gap-2">
          {onDelete ? (
            <button
              type="button"
              className="min-h-11 text-error underline"
              onClick={() => {
                if (!window.confirm("Delete this session?")) return;
                onDelete();
                onClose();
              }}
            >
              Delete
            </button>
          ) : (
            <span />
          )}
          <button type="submit" className={primaryButton}>
            {session ? "Save changes" : "Log session"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
