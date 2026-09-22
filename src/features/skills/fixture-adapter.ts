import sampleData from "../../../data/sample-skills.json";
import { calculateStreakMetrics } from "@/features/streaks/domain";
import { addIsoLocalDays, isoLocalDateAtTimezone } from "@/lib/local-date";
import {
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
export type FixtureOptions = {
  failList?: boolean;
  failListCount?: number;
  failMutations?: boolean;
  initialSkills?: Skill[];
  initialSessions?: Session[];
  now?: () => Date;
  pendingList?: boolean;
  pendingMutations?: boolean;
  timezone?: string;
  sessionSource?: () => Session[];
};

function summaryFor(
  skillId: string,
  sessions: Session[],
  now: Date,
  timezone: string,
): SkillSummary {
  const skillSessions = sessions.filter((session) => session.skillId === skillId);
  const streak = calculateStreakMetrics(
    skillSessions.map((session) => session.date),
    now,
    timezone,
  );
  return {
    totalHours: skillSessions.reduce((total, session) => total + session.durationMinutes, 0) / 60,
    weekHours:
      skillSessions
        .filter((session) => {
          const today = isoLocalDateAtTimezone(now, timezone);
          const monday = addIsoLocalDays(
            today,
            -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7),
          );
          return session.date >= monday && session.date <= today;
        })
        .reduce((total, session) => total + session.durationMinutes, 0) / 60,
    sessionCount: skillSessions.length,
    currentStreak: streak.currentDays,
    longestStreak: streak.longestDays,
    streakStatus: streak.status,
  };
}

export function createFixtureSkillsAdapter(options: FixtureOptions = {}): SkillsContract {
  let skills = structuredClone(options.initialSkills ?? sampleData.skills) as Skill[];
  const sessions = structuredClone(options.initialSessions ?? sampleData.sessions) as Session[];
  const sessionSource = options.sessionSource ?? (() => sessions);
  const now = options.now ?? (() => new Date());
  let listFailuresRemaining = options.failList
    ? Number.POSITIVE_INFINITY
    : (options.failListCount ?? 0);
  let nextId = skills.length + 1;
  const result = (skill: Skill): SkillWithSummary => ({
    ...skill,
    summary: summaryFor(skill.id, sessionSource(), now(), options.timezone ?? "UTC"),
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
    async list(skillIds) {
      if (options.pendingList) return new Promise<never>(() => {});
      if (listFailuresRemaining > 0) {
        listFailuresRemaining -= 1;
        return { ok: false, message: "Skills are unavailable. Try again later." };
      }
      return {
        ok: true,
        value: skills.filter((skill) => !skillIds || skillIds.includes(skill.id)).map(result),
      };
    },
    async create(input) {
      const error = validate(input);
      if (error) return error;
      if (options.pendingMutations) return new Promise<never>(() => {});
      return mutate(() => {
        const skill: Skill = {
          ...input,
          name: input.name.trim(),
          id: `fixture-skill-${nextId++}`,
          createdAt: now().toISOString(),
        };
        skills = [...skills, skill];
        return result(skill);
      });
    },
    async update(id, input: UpdateSkillInput) {
      const error = validate(input, id);
      if (error) return error;
      if (options.pendingMutations) return new Promise<never>(() => {});
      return mutate(() => {
        const index = skills.findIndex((skill) => skill.id === id);
        if (index === -1) throw new Error("Skill not found");
        const skill = { ...skills[index], ...input, name: input.name.trim() };
        skills[index] = skill;
        return result(skill);
      });
    },
    async remove(id) {
      if (options.pendingMutations) return new Promise<never>(() => {});
      return mutate(() => {
        skills = skills.filter((skill) => skill.id !== id);
      });
    },
  };
}
