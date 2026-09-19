import sampleData from "../../../data/sample-skills.json";
import {
  formatHours,
  fieldErrorsFor,
  type CreateSkillInput,
  type OperationFailure,
  type OperationResult,
  type Skill,
  type SkillSummary,
  type SkillWithSummary,
  type SkillsContract,
  type UpdateSkillInput,
  skillInputSchema,
} from "./domain";

type Session = { skillId: string; durationMinutes: number; date: string };
type FixtureOptions = { failList?: boolean; failMutations?: boolean; now?: () => Date };

function summaryFor(skillId: string, sessions: Session[], now: Date): SkillSummary {
  const skillSessions = sessions.filter((session) => session.skillId === skillId);
  const dates = new Set(skillSessions.map((session) => session.date));
  let streak = 0;
  const day = new Date(now);
  while (dates.has(day.toISOString().slice(0, 10))) {
    streak += 1;
    day.setUTCDate(day.getUTCDate() - 1);
  }
  return {
    totalHours: skillSessions.reduce((total, session) => total + session.durationMinutes, 0) / 60,
    sessionCount: skillSessions.length,
    currentStreak: streak,
  };
}

export function createFixtureSkillsAdapter(options: FixtureOptions = {}): SkillsContract {
  let skills = structuredClone(sampleData.skills) as Skill[];
  const sessions = structuredClone(sampleData.sessions) as Session[];
  const now = options.now ?? (() => new Date());
  const result = (skill: Skill): SkillWithSummary => ({
    ...skill,
    summary: summaryFor(skill.id, sessions, now()),
  });
  const mutate = <T>(action: () => T): OperationResult<T> => {
    if (options.failMutations)
      return { ok: false, message: "We could not save your change. Try again." };
    return { ok: true, value: action() };
  };
  const validate = (input: CreateSkillInput, excludedId?: string): OperationFailure | null => {
    const parsed = skillInputSchema.safeParse(input);
    if (!parsed.success)
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Check the form.",
        fieldErrors: fieldErrorsFor(parsed.error),
      };
    if (
      skills.some(
        (skill) =>
          skill.id !== excludedId &&
          skill.name.toLocaleLowerCase() === input.name.trim().toLocaleLowerCase(),
      )
    )
      return {
        ok: false,
        message: "A skill with this name already exists.",
        fieldErrors: { name: "A skill with this name already exists." },
      };
    return null;
  };
  return {
    async list() {
      return options.failList
        ? { ok: false, message: "Skills are unavailable. Try again later." }
        : { ok: true, value: skills.map(result) };
    },
    async create(input) {
      const error = validate(input);
      if (error) return error;
      return mutate(() => {
        const skill: Skill = {
          ...input,
          name: input.name.trim(),
          id: `skill-${crypto.randomUUID()}`,
          createdAt: new Date().toISOString(),
        };
        skills = [...skills, skill];
        return result(skill);
      });
    },
    async update(id, input: UpdateSkillInput) {
      const error = validate(input, id);
      if (error) return error;
      return mutate(() => {
        const index = skills.findIndex((skill) => skill.id === id);
        if (index === -1) throw new Error("Skill not found");
        const skill = { ...skills[index], ...input, name: input.name.trim() };
        skills[index] = skill;
        return result(skill);
      });
    },
    async remove(id) {
      return mutate(() => {
        skills = skills.filter((skill) => skill.id !== id);
      });
    },
  };
}

export const fixtureSkillsAdapter = createFixtureSkillsAdapter();
export { formatHours };
