import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Tables } from "@/lib/supabase/database.types";

import {
  normalizeSessionInput,
  type Session,
  type SessionOperationFailure,
  type SessionOperationResult,
  type SessionsContract,
} from "./domain";

type SessionsClient = SupabaseClient<Database>;
type SessionRow = Tables<"practice_sessions">;

const unavailableMessage = "Sessions are unavailable. Try again.";

function failure(message = unavailableMessage): SessionOperationFailure {
  return { ok: false, message };
}

function mapRow(row: SessionRow): Session {
  return {
    id: row.id,
    skillId: row.skill_id,
    durationMinutes: row.duration_minutes,
    practiceDate: row.practice_date,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDatabaseFailure(error: { code?: string; message?: string }): SessionOperationFailure {
  if (error.code === "23503")
    return failure("The selected skill is no longer available. Refresh and try again.");
  if (error.code === "23514" || error.message?.includes("practice_date cannot be in the future"))
    return failure("The practice date cannot be in the future.");
  return failure();
}

async function saveTimezone(client: SessionsClient, userId: string, timezone?: string) {
  if (!timezone) return null;
  const { error } = await client
    .from("user_preferences")
    .upsert({ user_id: userId, timezone }, { onConflict: "user_id" });
  return error ? mapDatabaseFailure(error) : null;
}

function valuesFor(
  input: Omit<ReturnType<typeof normalizeSessionInput> & { ok: true }, "ok">["value"],
) {
  return {
    skill_id: input.skillId,
    duration_minutes: input.durationMinutes,
    practice_date: input.practiceDate,
    notes: input.notes,
  };
}

export function createSupabaseSessionsAdapter(
  supabase: SessionsClient,
  userId: string,
): SessionsContract {
  return {
    async list(): Promise<SessionOperationResult<Session[]>> {
      const { data, error } = await supabase
        .from("practice_sessions")
        .select()
        .order("practice_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) return mapDatabaseFailure(error);
      return { ok: true, value: data.map(mapRow) };
    },
    async create(input) {
      const normalized = normalizeSessionInput(input);
      if (!normalized.ok) return normalized;
      const timezoneFailure = await saveTimezone(supabase, userId, normalized.value.timezone);
      if (timezoneFailure) return timezoneFailure;
      const values = valuesFor(normalized.value);
      const { data, error } = await supabase
        .from("practice_sessions")
        .insert({ ...values, user_id: userId })
        .select()
        .single();
      return error ? mapDatabaseFailure(error) : { ok: true, value: mapRow(data) };
    },
    async update(id, input) {
      const normalized = normalizeSessionInput(input);
      if (!normalized.ok) return normalized;
      const timezoneFailure = await saveTimezone(supabase, userId, normalized.value.timezone);
      if (timezoneFailure) return timezoneFailure;
      const values = valuesFor(normalized.value);
      const { data, error } = await supabase
        .from("practice_sessions")
        .update(values)
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error) return mapDatabaseFailure(error);
      return data
        ? { ok: true, value: mapRow(data) }
        : failure("This session is no longer available. Refresh and try again.");
    },
    async remove(id) {
      const { error } = await supabase.from("practice_sessions").delete().eq("id", id);
      return error ? mapDatabaseFailure(error) : { ok: true, value: undefined };
    },
  };
}
