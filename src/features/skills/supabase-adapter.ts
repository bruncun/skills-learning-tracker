import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Tables } from "@/lib/supabase/database.types";
import { isStreakStatus } from "@/features/streaks/domain";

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
type SummaryRow = Database["public"]["Views"]["dashboard_skill_summaries"]["Row"];

const unavailableMessage = "Skills are unavailable. Try again.";
const duplicateNameMessage = "A skill with this name already exists.";

function failure(
  message = unavailableMessage,
  fieldErrors?: OperationFailure["fieldErrors"],
): OperationFailure {
  return fieldErrors ? { ok: false, message, fieldErrors } : { ok: false, message };
}

function mapRow(row: SkillsRow, summary?: SummaryRow): SkillWithSummary {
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
  return {
    ...skill,
    summary: summary
      ? {
          totalHours: Number(summary.total_hours),
          weekHours: Number(summary.week_hours),
          sessionCount: Number(summary.session_count),
          currentStreak: Number(summary.current_streak),
          longestStreak: Number(summary.longest_streak),
          streakStatus: isStreakStatus(summary.streak_status) ? summary.streak_status : "none",
        }
      : {
          totalHours: 0,
          weekHours: 0,
          sessionCount: 0,
          currentStreak: 0,
          longestStreak: 0,
          streakStatus: "none",
        },
  };
}

function validate(
  input: CreateSkillInput,
): { ok: true; value: CreateSkillInput } | OperationFailure {
  const parsed = skillInputSchema.safeParse(input);
  if (!parsed.success)
    return failure(
      parsed.error.issues[0]?.message ?? "Check the form.",
      fieldErrorsFor(parsed.error),
    );
  return { ok: true, value: parsed.data };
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
    async list(skillIds): Promise<OperationResult<SkillWithSummary[]>> {
      const [{ data: skills, error: skillsError }, { data: summaries, error: summariesError }] =
        await Promise.all([
          skillIds?.length
            ? supabase
                .from("skills")
                .select()
                .in("id", skillIds)
                .order("created_at", { ascending: true })
            : supabase.from("skills").select().order("created_at", { ascending: true }),
          skillIds?.length
            ? supabase.from("dashboard_skill_summaries").select().in("skill_id", skillIds)
            : supabase.from("dashboard_skill_summaries").select(),
        ]);
      const error = skillsError ?? summariesError;
      if (error || !skills || !summaries) return mapDatabaseFailure(error ?? {});
      const summaryBySkillId = new Map(summaries.map((summary) => [summary.skill_id, summary]));
      return {
        ok: true,
        value: skills.map((skill) => mapRow(skill, summaryBySkillId.get(skill.id))),
      };
    },
    async create(input) {
      const validated = validate(input);
      if (!validated.ok) return validated;
      const { data, error } = await supabase
        .from("skills")
        .insert({ ...valuesFor(validated.value), user_id: userId })
        .select()
        .single();
      if (error) return mapDatabaseFailure(error);
      return { ok: true, value: mapRow(data) };
    },
    async update(id, input: UpdateSkillInput) {
      const validated = validate(input);
      if (!validated.ok) return validated;
      const { data, error } = await supabase
        .from("skills")
        .update(valuesFor(validated.value))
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
