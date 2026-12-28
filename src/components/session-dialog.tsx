"use client";

import { useRef, useState } from "react";
import type { Session, SessionInput, Skill } from "@/lib/data";
import { toDay } from "@/lib/dates";
import { formatDuration, parseDuration } from "@/lib/duration";
import { DateField } from "./date-field";
import { Dot } from "./parts";
import { ConfirmButton, Modal, RadioChip } from "./ui";

const PRESETS = [15, 30, 45, 60, 90];

export function SessionDialog({
  skills,
  session,
  reflect,
  questionFor,
  defaultSkillId,
  timed,
  onSave,
  onDelete,
  onClose,
}: {
  skills: Skill[];
  session?: Session;
  /** Opened to write the note. */
  reflect?: boolean;
  questionFor: (skill: Skill) => string;
  defaultSkillId?: string;
  /** Practice from the timer, to check before saving. Closing keeps the timer; discarding ends it. */
  timed?: { minutes: number; day: string; onDiscard: () => void };
  onSave: (input: SessionInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const today = toDay(new Date());
  const [skillId, setSkillId] = useState(session?.skill_id ?? defaultSkillId ?? skills[0]?.id);
  const known = session?.duration_minutes ?? timed?.minutes;
  const [duration, setDuration] = useState(known ? formatDuration(known) : "");
  const [day, setDay] = useState(session?.practiced_on ?? timed?.day ?? today);
  const [notes, setNotes] = useState(session?.notes ?? "");
  const [showNotes, setShowNotes] = useState(Boolean(session?.notes) || Boolean(reflect));
  const [tried, setTried] = useState(false);
  const durationInput = useRef<HTMLInputElement>(null);
  const minutes = parseDuration(duration);
  const skill = skills.find((s) => s.id === skillId);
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
    <Modal title={session ? "Edit session" : timed ? "Log this session" : "Log past session"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <fieldset>
          <legend className="field-label">Skill</legend>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <RadioChip key={skill.id} name="skill" checked={skillId === skill.id} onChange={() => setSkillId(skill.id)}>
                <Dot color={skill.color} className="size-2.5" />
                {skill.name}
              </RadioChip>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="duration" className="field-label">How long?</label>
          <input
            ref={durationInput}
            id="duration"
            autoFocus={!reflect}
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
                className="chip px-0 whitespace-nowrap max-[22.5rem]:text-xs"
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
          <div>
            <label htmlFor="notes" className="field-label">Notes</label>
            <p id="notes-help" className="mb-2 text-sm text-text-secondary">{skill && questionFor(skill)}</p>
            <textarea
              id="notes"
              aria-describedby="notes-help"
              rows={3}
              maxLength={5000}
              autoFocus={!session?.notes}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="field resize-none py-3"
            />
          </div>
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
          {timed && (
            <ConfirmButton
              label="Discard"
              title="Discard this session?"
              body={`The ${formatDuration(timed.minutes)} you timed won't be logged.`}
              onConfirm={() => {
                timed.onDiscard();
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
