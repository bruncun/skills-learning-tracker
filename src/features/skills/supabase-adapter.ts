import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Tables } from "@/lib/supabase/database.types";

import {
  fieldErrorsFor,
  skillInputSchema,
  type CreateSkillInput,
  type OperationFailure,
  type OperationResult,
  type Skill,
  type SkillWithSummary,
  type SkillsContract,
  type UpdateSkillInput,
} from "./domain";

type SkillsClient = SupabaseClient<Database>;
type SkillsRow = Tables<"skills">;

const unavailableMessage = "Skills are unavailable. Try again.";
const duplicateNameMessage = "A skill with this name already exists.";

function failure(
  message = unavailableMessage,
  fieldErrors?: OperationFailure["fieldErrors"],
): OperationFailure {
  return fieldErrors ? { ok: false, message, fieldErrors } : { ok: false, message };
}

function mapRow(row: SkillsRow): SkillWithSummary {
  const goal =
    row.goal_type === "weekly" && row.goal_target_hours !== null
      ? { type: "weekly" as const, targetHours: Number(row.goal_target_hours) }
      : row.goal_type === "total" && row.goal_target_hours !== null
        ? { type: "total" as const, targetHours: Number(row.goal_target_hours) }
        : null;
  const skill: Skill = {
    id: row.id,
    name: row.name,
    color: row.color as Skill["color"],
    goal,
    createdAt: row.created_at,
  };
  return { ...skill, summary: { totalHours: 0, sessionCount: 0, currentStreak: 0 } };
}

function validate(input: CreateSkillInput): OperationFailure | null {
  const parsed = skillInputSchema.safeParse(input);
  if (!parsed.success)
    return failure(
      parsed.error.issues[0]?.message ?? "Check the form.",
      fieldErrorsFor(parsed.error),
    );
  return null;
}

function mapDatabaseFailure(error: { code?: string; message?: string }): OperationFailure {
  if (error.code === "23505") return failure(duplicateNameMessage, { name: duplicateNameMessage });
  if (error.code === "23514") return failure("Check the form.");
  return failure();
}

function valuesFor(input: CreateSkillInput) {
  return {
    name: input.name.trim(),
    color: input.color,
    goal_type: input.goal?.type ?? null,
    goal_target_hours: input.goal?.targetHours ?? null,
  };
}

export function createSupabaseSkillsAdapter(
  supabase: SkillsClient,
  userId: string,
): SkillsContract {
  return {
    async list(): Promise<OperationResult<SkillWithSummary[]>> {
      const { data, error } = await supabase
        .from("skills")
        .select()
        .order("created_at", { ascending: true });
      if (error) return mapDatabaseFailure(error);
      return { ok: true, value: data.map(mapRow) };
    },
    async create(input) {
      const validationFailure = validate(input);
      if (validationFailure) return validationFailure;
      const { data, error } = await supabase
        .from("skills")
        .insert({ ...valuesFor(input), user_id: userId })
        .select()
        .single();
      if (error) return mapDatabaseFailure(error);
      return { ok: true, value: mapRow(data) };
    },
    async update(id, input: UpdateSkillInput) {
      const validationFailure = validate(input);
      if (validationFailure) return validationFailure;
      const { data, error } = await supabase
        .from("skills")
        .update(valuesFor(input))
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error) return mapDatabaseFailure(error);
      if (!data) return failure("This skill is no longer available. Refresh and try again.");
      return { ok: true, value: mapRow(data) };
    },
    async remove(id) {
      const { error } = await supabase.from("skills").delete().eq("id", id);
      if (error) return mapDatabaseFailure(error);
      return { ok: true, value: undefined };
    },
  };
}
