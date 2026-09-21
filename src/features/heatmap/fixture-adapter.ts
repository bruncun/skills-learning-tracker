import sampleData from "../../../data/sample-skills.json";

import type {
  DailySkillActivity,
  HeatmapContract,
  HeatmapDataset,
  HeatmapQuery,
  HeatmapResult,
  HeatmapSkill,
} from "./domain";
import { buildHeatmapDataset } from "./domain";

type FixtureSession = { skillId: string; durationMinutes: number; date: string };

export type FixtureHeatmapOptions = {
  failList?: boolean;
  now?: () => Date;
  sessions?: FixtureSession[];
  skills?: HeatmapSkill[];
  timezone?: string;
};

export type FixtureHeatmapAdapter = HeatmapContract & {
  getDataset(query: HeatmapQuery): Promise<HeatmapResult<HeatmapDataset>>;
};

function activityFor(
  query: HeatmapQuery,
  skills: HeatmapSkill[],
  sessions: FixtureSession[],
): DailySkillActivity[] {
  const skillsById = new Map(skills.map((skill) => [skill.id, skill]));
  const totals = new Map<string, DailySkillActivity>();
  for (const session of sessions) {
    if (session.date < query.startDate || session.date > query.endDate) continue;
    if (query.skillId && session.skillId !== query.skillId) continue;
    const skill = skillsById.get(session.skillId);
    if (!skill) continue;
    const key = `${session.date}:${skill.id}`;
    const current = totals.get(key);
    totals.set(key, {
      date: session.date,
      skill,
      totalMinutes: (current?.totalMinutes ?? 0) + session.durationMinutes,
      sessionCount: (current?.sessionCount ?? 0) + 1,
    });
  }
  return [...totals.values()].toSorted(
    (left, right) =>
      left.date.localeCompare(right.date) || left.skill.name.localeCompare(right.skill.name),
  );
}

export function createFixtureHeatmapAdapter(
  options: FixtureHeatmapOptions = {},
): FixtureHeatmapAdapter {
  const skills = structuredClone(options.skills ?? sampleData.skills) as HeatmapSkill[];
  const sessions = structuredClone(options.sessions ?? sampleData.sessions) as FixtureSession[];
  const listActivity = async (
    query: HeatmapQuery,
  ): Promise<HeatmapResult<DailySkillActivity[]>> => {
    if (options.failList)
      return { ok: false, message: "Heatmap activity is unavailable. Try again later." };
    return { ok: true, value: activityFor(query, skills, sessions) };
  };
  return {
    listActivity,
    async getDataset(query) {
      const result = await listActivity(query);
      if (!result.ok) return result;
      return {
        ok: true,
        value: buildHeatmapDataset(
          query,
          result.value,
          (options.now ?? (() => new Date()))(),
          options.timezone ?? "UTC",
        ),
      };
    },
  };
}
