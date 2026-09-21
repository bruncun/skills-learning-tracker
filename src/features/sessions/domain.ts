import type { Tables } from "@/lib/supabase/database.types";
import { zodFieldErrors } from "@/lib/zod-field-errors";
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

function isNotFutureDate(value: string) {
  return value <= new Date().toISOString().slice(0, 10);
}

const durationSchema = z
  .string()
  .trim()
  .superRefine((value, context) => {
    const result = parseDuration(value);
    if (!result.ok) context.addIssue({ code: "custom", message: result.message });
  })
  .transform((value) => {
    const result = parseDuration(value);
    return result.ok
      ? { durationMinutes: result.durationMinutes, warning: result.warning }
      : { durationMinutes: 0, warning: undefined };
  });

export const sessionInputSchema = z
  .object({
    skillId: z.string().trim().min(1, "Select a skill."),
    duration: durationSchema,
    practiceDate: z
      .string()
      .trim()
      .refine(isValidDate, "Enter a valid practice date.")
      .refine(isNotFutureDate, "The practice date cannot be in the future."),
    notes: z
      .string()
      .trim()
      .max(2_000, "Notes must be 2,000 characters or fewer.")
      .nullable()
      .optional()
      .transform((value) => value || null),
    timezone: z
      .string()
      .trim()
      .refine((value) => !value || isValidTimezone(value), "Enter a valid IANA timezone.")
      .optional()
      .transform((value) => value || undefined),
  })
  .transform(({ duration, ...input }) => ({
    ...input,
    durationMinutes: duration.durationMinutes,
    ...(duration.warning ? { durationWarning: duration.warning } : {}),
  }));

export function normalizeSessionInput(
  input: SessionInput,
): { ok: true; value: NormalizedSessionInput; durationWarning?: string } | SessionOperationFailure {
  const parsed = sessionInputSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error, [
      "skillId",
      "duration",
      "practiceDate",
      "notes",
      "timezone",
    ]);
    return {
      ok: false,
      message: Object.values(fieldErrors)[0] ?? "Check the form.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    value: {
      skillId: parsed.data.skillId,
      durationMinutes: parsed.data.durationMinutes,
      practiceDate: parsed.data.practiceDate,
      notes: parsed.data.notes,
      ...(parsed.data.timezone ? { timezone: parsed.data.timezone } : {}),
    },
    ...(parsed.data.durationWarning ? { durationWarning: parsed.data.durationWarning } : {}),
  };
}
