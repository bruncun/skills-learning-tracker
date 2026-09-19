export const SKILL_PALETTE = [
  "#059669",
  "#8B5CF6",
  "#3178C6",
  "#EF4444",
  "#F97316",
  "#EC4899",
  "#0EA5E9",
  "#EAB308",
] as const;

export type SkillColor = (typeof SKILL_PALETTE)[number];
export type GoalType = "weekly" | "total";
export type SkillGoal = { type: GoalType; targetHours: number };
export type SkillSummary = { totalHours: number; sessionCount: number; currentStreak: number };
export type Skill = {
  id: string;
  name: string;
  color: SkillColor;
  goal: SkillGoal | null;
  createdAt: string;
};
export type SkillWithSummary = Skill & { summary: SkillSummary };
export type SkillInput = { name: string; color: SkillColor; goal: SkillGoal | null };
export type CreateSkillInput = SkillInput;
export type UpdateSkillInput = SkillInput;
export type OperationResult<T> = { ok: true; value: T } | { ok: false; message: string };
export type SkillsContract = {
  list(): Promise<OperationResult<SkillWithSummary[]>>;
  create(input: CreateSkillInput): Promise<OperationResult<SkillWithSummary>>;
  update(id: string, input: UpdateSkillInput): Promise<OperationResult<SkillWithSummary>>;
  remove(id: string): Promise<OperationResult<void>>;
};

export type ValidationErrors = Partial<Record<"name" | "color" | "goal", string>>;

export function validateSkillInput(input: {
  name: string;
  color: string;
  goal: SkillGoal | null;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = input.name.trim();
  if (name.length === 0 || name.length > 80)
    errors.name = "Enter a skill name from 1 to 80 characters.";
  if (!SKILL_PALETTE.includes(input.color as SkillColor))
    errors.color = "Select a color from the fixed palette.";
  if (
    input.goal &&
    (!Number.isFinite(input.goal.targetHours) ||
      input.goal.targetHours < 0.25 ||
      input.goal.targetHours > 10_000)
  ) {
    errors.goal = "Enter goal hours from 0.25 to 10,000.";
  }
  return errors;
}

export function formatHours(hours: number): string {
  return `${hours % 1 === 0 ? hours : hours.toFixed(2).replace(/0+$/, "")} h`;
}

export function formatGoal(goal: SkillGoal | null): string {
  if (!goal) return "No goal set";
  return `${formatHours(goal.targetHours)} ${goal.type === "weekly" ? "each week" : "total goal"}`;
}
