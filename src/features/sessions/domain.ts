import type { Tables } from "@/lib/supabase/database.types";
import { z } from "zod";

import type { OperationFailure } from "@/features/skills/domain";

type SessionRow = Tables<"practice_sessions">;

export type Session = {
  id: SessionRow["id"];
  skillId: SessionRow["skill_id"];
  durationMinutes: SessionRow["duration_minutes"];
  practiceDate: SessionRow["practice_date"];
  notes: SessionRow["notes"];
  createdAt: SessionRow["created_at"];
  updatedAt: SessionRow["updated_at"];
};

export type SessionInput = {
  skillId: string;
  duration: string;
  practiceDate: string;
  notes?: string | null;
  timezone?: string;
};

export type NormalizedSessionInput = {
  skillId: string;
  durationMinutes: number;
  practiceDate: string;
  notes: string | null;
  timezone?: string;
};

export type SessionValidationErrors = Partial<
  Record<"skillId" | "duration" | "practiceDate" | "notes" | "timezone", string>
>;

export type SessionOperationFailure = Omit<OperationFailure, "fieldErrors"> & {
  fieldErrors?: SessionValidationErrors;
};

export type SessionOperationResult<T> = { ok: true; value: T } | SessionOperationFailure;

export type SessionsContract = {
  list(): Promise<SessionOperationResult<Session[]>>;
  create(input: SessionInput): Promise<SessionOperationResult<Session>>;
  update(id: string, input: SessionInput): Promise<SessionOperationResult<Session>>;
  remove(id: string): Promise<SessionOperationResult<void>>;
};

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export function parseDuration(
  value: string,
): { ok: true; durationMinutes: number; warning?: string } | { ok: false; message: string } {
  const duration = value.trim().toLowerCase();
  let minutes: number | null = null;

  if (/^\d+$/.test(duration)) minutes = Number(duration);
  else if (/^\d+\.\d+$/.test(duration)) minutes = Number(duration) * 60;
  else {
    const match = /^(\d+)\s*h(?:\s*(\d+)\s*m)?$/.exec(duration);
    if (match) minutes = Number(match[1]) * 60 + Number(match[2] ?? 0);
  }

  if (!minutes || !Number.isFinite(minutes) || minutes <= 0 || !Number.isInteger(minutes))
    return { ok: false, message: "Enter a positive duration, for example 45, 1h 30m, or 1.5." };

  return minutes > 480
    ? { ok: true, durationMinutes: minutes, warning: "This session is longer than eight hours." }
    : { ok: true, durationMinutes: minutes };
}

function isValidDate(value: string) {
  if (!datePattern.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidTimezone(timezone: string) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function normalizeSessionInput(
  input: SessionInput,
): { ok: true; value: NormalizedSessionInput; durationWarning?: string } | SessionOperationFailure {
  const errors: SessionValidationErrors = {};
  const skillId = input.skillId.trim();
  const practiceDate = input.practiceDate.trim();
  const notes = input.notes?.trim() || null;
  const timezone = input.timezone?.trim() || undefined;
  const parsedDuration = parseDuration(input.duration);
  const durationMinutes = parsedDuration.ok ? parsedDuration.durationMinutes : 0;
  const durationWarning = parsedDuration.ok ? parsedDuration.warning : undefined;

  if (!skillId) errors.skillId = "Select a skill.";
  if (!parsedDuration.ok) errors.duration = parsedDuration.message;
  if (!isValidDate(practiceDate)) errors.practiceDate = "Enter a valid practice date.";
  if (notes && notes.length > 2_000) errors.notes = "Notes must be 2,000 characters or fewer.";
  if (timezone && !isValidTimezone(timezone)) errors.timezone = "Enter a valid IANA timezone.";

  if (Object.keys(errors).length > 0)
    return {
      ok: false,
      message: Object.values(errors)[0] ?? "Check the form.",
      fieldErrors: errors,
    };

  return {
    ok: true,
    value: {
      skillId,
      durationMinutes,
      practiceDate,
      notes,
      ...(timezone ? { timezone } : {}),
    },
    ...(durationWarning ? { durationWarning } : {}),
  };
}

export const sessionInputSchema = z.object({
  skillId: z.string(),
  duration: z.string(),
  practiceDate: z.string(),
  notes: z.string().nullable().optional(),
  timezone: z.string().optional(),
});
