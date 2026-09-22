import type { Tables } from "@/lib/supabase/database.types";
import type { StreakStatus } from "@/features/streaks/domain";
import { zodFieldErrors } from "@/lib/zod-field-errors";
import { z } from "zod";
import { SKILL_PALETTE, type SkillColor } from "./skill-colors";

export { SKILL_PALETTE } from "./skill-colors";
export type { SkillColor } from "./skill-colors";

export const skillColorSchema = z.enum(SKILL_PALETTE);
export const skillGoalSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("weekly"),
    targetHours: z
      .number()
      .min(0.25, "Enter weekly goal hours from 0.25 to 168.")
      .max(168, "Enter weekly goal hours from 0.25 to 168."),
  }),
  z.object({
    type: z.literal("total"),
    targetHours: z
      .number()
      .min(0.25, "Enter total goal hours from 0.25 to 10,000.")
      .max(10_000, "Enter total goal hours from 0.25 to 10,000."),
  }),
]);
export const skillInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a skill name from 1 to 80 characters.")
    .max(80, "Enter a skill name from 1 to 80 characters."),
  color: skillColorSchema,
  goal: skillGoalSchema.nullable(),
});

export type GoalType = z.infer<typeof skillGoalSchema>["type"];
export type SkillGoal = z.infer<typeof skillGoalSchema>;
export type SkillSummary = {
  totalHours: number;
  weekHours: number;
  sessionCount: number;
  currentStreak: number;
  longestStreak: number;
  streakStatus: StreakStatus;
};
type SkillRow = Tables<"skills">;
export type Skill = Pick<SkillRow, "id" | "name"> & {
  color: SkillColor;
  goal: SkillGoal | null;
  createdAt: SkillRow["created_at"];
};
export type SkillWithSummary = Skill & { summary: SkillSummary };
export type SkillInput = z.infer<typeof skillInputSchema>;
export type CreateSkillInput = SkillInput;
export type UpdateSkillInput = SkillInput;
export type OperationFailure = { ok: false; message: string; fieldErrors?: ValidationErrors };
export type OperationResult<T> = { ok: true; value: T } | OperationFailure;
export type SkillsContract = {
  list(skillIds?: string[]): Promise<OperationResult<SkillWithSummary[]>>;
  create(input: CreateSkillInput): Promise<OperationResult<SkillWithSummary>>;
  update(id: string, input: UpdateSkillInput): Promise<OperationResult<SkillWithSummary>>;
  remove(id: string): Promise<OperationResult<void>>;
};

export type ValidationErrors = Partial<Record<"name" | "color" | "goal", string>>;

export function fieldErrorsFor(error: z.ZodError): ValidationErrors {
  return zodFieldErrors(error, ["name", "color", "goal"]);
}

export function formatHours(hours: number): string {
  return `${hours % 1 === 0 ? hours : hours.toFixed(2).replace(/0+$/, "")}h`;
}

export function formatGoal(goal: SkillGoal | null): string {
  if (!goal) return "No goal set";
  return `${formatHours(goal.targetHours)} ${goal.type === "weekly" ? "each week" : "total goal"}`;
}

export function goalProgress(
  summary: SkillSummary,
  goal: SkillGoal | null,
): {
  copy: string;
  value: number | null;
} {
  if (!goal) return { copy: "No goal set", value: null };
  const hours = goal.type === "weekly" ? summary.weekHours : summary.totalHours;
  if (goal.type === "weekly")
    return {
      copy: `${formatHours(hours)} of ${formatHours(goal.targetHours)} this week`,
      value: hours / goal.targetHours,
    };
  return {
    copy: `${Math.round((hours / goal.targetHours) * 100)}% of ${formatHours(goal.targetHours)}`,
    value: hours / goal.targetHours,
  };
}
