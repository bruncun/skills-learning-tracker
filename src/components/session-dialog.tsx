"use client";

import { Timer } from "lucide-react";
import { useRef, useState } from "react";
import type { Session, SessionInput, Skill } from "@/lib/data";
import { toDay } from "@/lib/dates";
import { formatDuration, parseDuration } from "@/lib/duration";
import { DateField } from "./date-field";
import { ConfirmButton, Modal } from "./ui";

const PRESETS = [15, 30, 45, 60, 90];

export function SessionDialog({
  skills,
  session,
  defaultSkillId,
  timed,
  onStartTimer,
  onSave,
  onDelete,
  onClose,
}: {
  skills: Skill[];
  session?: Session;
  defaultSkillId?: string;
  /** Practice from the timer, to check before saving. */
  timed?: { minutes: number; day: string };
  onStartTimer?: (skillId: string) => void;
  onSave: (input: SessionInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const today = toDay(new Date());
  const [skillId, setSkillId] = useState(session?.skill_id ?? defaultSkillId ?? skills[0]?.id);
  const [duration, setDuration] = useState(session ? formatDuration(session.duration_minutes) : timed ? formatDuration(timed.minutes) : "");
  const [day, setDay] = useState(session?.practiced_on ?? timed?.day ?? today);
  const [notes, setNotes] = useState(session?.notes ?? "");
  const [showNotes, setShowNotes] = useState(Boolean(session?.notes));
  const [tried, setTried] = useState(false);
  const durationInput = useRef<HTMLInputElement>(null);
  const minutes = parseDuration(duration);
  const invalid = tried && !minutes;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!minutes) {
      setTried(true);
      durationInput.current?.focus();
      return;
    }
    onSave({ skill_id: skillId, duration_minutes: minutes, practiced_on: day, notes: notes.trim() || null });
    onClose();
  }

  return (
    <Modal title={session ? "Edit session" : "Log a session"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Skill</legend>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <label key={skill.id} className="chip">
                <input type="radio" name="skill" className="sr-only" checked={skillId === skill.id} onChange={() => setSkillId(skill.id)} />
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: skill.color }} />
                {skill.name}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor="duration" className="text-sm font-semibold">How long?</label>
            {onStartTimer && (
              <button
                type="button"
                className="-my-3 -mr-2 flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-accent hover:bg-bg-tertiary"
                onClick={() => onStartTimer(skillId)}
              >
                <Timer className="size-4" aria-hidden /> Time it instead
              </button>
            )}
          </div>
          <input
            ref={durationInput}
            id="duration"
            autoFocus
            autoComplete="off"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            placeholder="45 or 1h 30m"
            aria-invalid={invalid}
            aria-describedby="duration-help"
            className="field font-heading min-h-16 text-center text-2xl font-bold placeholder:font-normal placeholder:text-text-tertiary"
          />
          <div className="mt-2 grid grid-cols-5 gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={minutes === preset}
                onClick={() => setDuration(formatDuration(preset))}
                className="chip px-0"
              >
                {formatDuration(preset)}
              </button>
            ))}
          </div>
          <p id="duration-help" role="status" className={`mt-2 text-sm empty:hidden ${invalid ? "text-error" : "text-text-secondary"}`}>
            {invalid
              ? 'Enter a time like "45", "1h 30m" or "1.5" (hours), up to 24 hours.'
              : minutes && minutes > 480
                ? "That's over 8 hours. Is it right?"
                : ""}
          </p>
        </div>

        <DateField value={day} today={today} onChange={setDay} />

        {showNotes ? (
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Notes
            <textarea
              rows={3}
              maxLength={5000}
              autoFocus={!session?.notes}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="What clicked? What needs work?"
              className="field resize-none py-3 font-normal"
            />
          </label>
        ) : (
          <button type="button" className="-ml-3 min-h-11 self-start px-3 text-sm font-semibold text-accent hover:bg-bg-tertiary" onClick={() => setShowNotes(true)}>
            + Add a note
          </button>
        )}

        <div className="flex items-center justify-between gap-3">
          {onDelete && (
            <ConfirmButton
              label="Delete"
              title="Delete this session?"
              body="It will be removed from your history, streaks and heatmap."
              onConfirm={() => {
                onDelete();
                onClose();
              }}
            />
          )}
          <button type="submit" className="btn btn-primary min-h-12 flex-1">
            {session ? "Save changes" : minutes ? `Log ${formatDuration(minutes)}` : "Log session"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
