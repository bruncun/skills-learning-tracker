export const SKILL_COLORS = [
  { value: "#059669", name: "Emerald" },
  { value: "#8B5CF6", name: "Violet" },
  { value: "#3178C6", name: "Blue" },
  { value: "#EF4444", name: "Red" },
  { value: "#F97316", name: "Orange" },
  { value: "#EC4899", name: "Pink" },
  { value: "#0EA5E9", name: "Sky blue" },
  { value: "#EAB308", name: "Amber" },
] as const;

export type SkillColor = (typeof SKILL_COLORS)[number]["value"];
export const SKILL_PALETTE = SKILL_COLORS.map(({ value }) => value) as unknown as readonly [
  SkillColor,
  ...SkillColor[],
];

export function skillColorName(color: SkillColor): string {
  return SKILL_COLORS.find((option) => option.value === color)?.name ?? color;
}
