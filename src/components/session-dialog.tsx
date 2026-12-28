"use client";

import { useEffect, useRef, useState } from "react";
import type { Session, SessionInput, Skill } from "@/lib/data";
import { toDay } from "@/lib/dates";
import { formatDuration, parseDuration } from "@/lib/duration";
import { DateField } from "./date-field";
import { Dot } from "./parts";
import { ConfirmButton, Modal, RadioChip, RequiredLabel } from "./ui";

const PRESETS = [15, 30, 45, 60, 90];

export function SessionDialog({
  skills,
  session,
  questions = {},
  defaultSkillId,
  timed,
  onSave,
  onDelete,
  onClose,
}: {
  skills: Skill[];
  session?: Session;
  /** By skill id: something to write a note about. */
  questions?: Record<string, string>;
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
  const [tried, setTried] = useState(false);
  const durationInput = useRef<HTMLInputElement>(null);
  const minutes = parseDuration(duration);
  const invalid = tried && !minutes;
  const question = !session?.notes && questions[skillId];
  const chosen = useRef<HTMLDivElement>(null);
  // on phones the skills are one row that scrolls sideways
  useEffect(() => {
    chosen.current?.querySelector("label:has(:checked)")?.scrollIntoView({ block: "nearest", inline: "center" }); // newer browsers return a promise, which an effect can't
  }, []);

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
        <fieldset className="min-w-0">
          <legend className="field-label">Skill</legend>
          <div ref={chosen} className="flex gap-2 max-md:-mx-6 max-md:-my-1 max-md:overflow-x-auto max-md:px-6 max-md:py-1 max-md:[scrollbar-width:none] max-md:*:shrink-0 md:flex-wrap">
            {skills.map((skill) => (
              <RadioChip key={skill.id} name="skill" checked={skillId === skill.id} onChange={() => setSkillId(skill.id)}>
                <Dot color={skill.color} className="size-2.5" />
                {skill.name}
              </RadioChip>
            ))}
          </div>
        </fieldset>

        <div>
          <RequiredLabel htmlFor="duration">How long?</RequiredLabel>
          <input
            ref={durationInput}
            id="duration"
            required
            autoFocus
            autoComplete="off"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            placeholder="45 or 1h 30m"
            aria-invalid={invalid}
            aria-describedby="duration-help"
            className="field font-heading min-h-16 text-center text-2xl font-semibold placeholder:font-normal placeholder:text-text-tertiary"
          />
          <div className="mt-2 grid grid-cols-5 gap-2 @max-[17rem]:grid-cols-3">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={minutes === preset}
                onClick={() => setDuration(formatDuration(preset))}
                className="chip px-0 whitespace-nowrap @max-[19.3rem]:text-xs"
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

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="note" className="field-label">{question ? <><span className="sr-only">Note: </span>{question}</> : "Note"}</label>
            <span className="text-xs text-text-secondary">Optional</span>
          </div>
          <textarea
            id="note"
            rows={1}
            maxLength={5000}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Add a note"
            className="field field-sizing-content max-h-40 resize-none py-3"
          />
        </div>

        <DateField value={day} today={today} onChange={setDay} />

        {/* stays in view when the form is taller than the screen */}
        <div className="sticky -bottom-6 -mx-6 -mb-6 flex items-center justify-between gap-3 bg-surface px-6 pt-1 pb-6">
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
          <button type="submit" className="btn btn-primary btn-lg flex-1">
            {session ? "Save changes" : minutes ? `Log ${formatDuration(minutes)}` : "Log session"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
