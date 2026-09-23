"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  SessionsView,
  type SessionActivityKey,
  type SessionDefaultContext,
  type SessionMutation,
} from "@/features/sessions/sessions-view";
import { SkillsOverview } from "@/features/skills/skills-overview";
import type { SkillsContract, SkillWithSummary } from "@/features/skills/domain";
import type { SessionsContract } from "@/features/sessions/domain";
import type { DashboardStreakSummary, StreaksContract } from "@/features/streaks/domain";
import {
  type DailySkillActivity,
  type HeatmapContract,
  type HeatmapQuery,
} from "@/features/heatmap/domain";
import { addIsoLocalMonths } from "@/lib/local-date";

export type DashboardHeatmapContext = { today: string; timezone: string };

export function desktopQueryForToday(today: string): HeatmapQuery {
  return { endDate: today, startDate: addIsoLocalMonths(`${today.slice(0, 7)}-01`, -5) };
}

export function replaceActivityForDates(
  activity: DailySkillActivity[],
  dates: string[],
  replacement: DailySkillActivity[],
): DailySkillActivity[] {
  const affected = new Set(dates);
  return [...activity.filter((item) => !affected.has(item.date)), ...replacement];
}

export function targetedRefreshQueries(
  query: HeatmapQuery,
  activityKeys: SessionActivityKey[],
): HeatmapQuery[] {
  const dates = [
    ...new Set(
      activityKeys
        .filter(
          (key) =>
            key.practiceDate >= query.startDate &&
            key.practiceDate <= query.endDate &&
            (!query.skillId || key.skillId === query.skillId),
        )
        .map((key) => key.practiceDate),
    ),
  ];
  return dates.map((date) => ({
    startDate: date,
    endDate: date,
    ...(query.skillId ? { skillId: query.skillId } : {}),
  }));
}

export function celebrationTargets(
  previous: DashboardStreakSummary | null,
  next: DashboardStreakSummary,
  affectedSkillIds: string[],
): { overall: boolean; skillIds: string[] } {
  if (!previous) return { overall: false, skillIds: [] };
  const skillIds = [...new Set(affectedSkillIds)].filter((skillId) => {
    const before = previous.bySkillId[skillId];
    const after = next.bySkillId[skillId];
    return Boolean(
      before && after && after.status === "active" && after.currentDays > before.currentDays,
    );
  });
  return {
    overall:
      next.overall.status === "active" && next.overall.currentDays > previous.overall.currentDays,
    skillIds,
  };
}

/** Coordinates dashboard feature contracts without sharing feature state. */
export function DashboardClient({
  defaultSessionContext,
  sessions,
  skills,
  streaks,
  heatmap: _heatmap,
  heatmapContext: _heatmapContext,
}: Readonly<{
  defaultSessionContext?: SessionDefaultContext;
  heatmap?: HeatmapContract;
  heatmapContext?: DashboardHeatmapContext;
  sessions: SessionsContract;
  skills: SkillsContract;
  streaks: StreaksContract;
}>) {
  const [skillData, setSkillData] = useState<SkillWithSummary[]>([]);
  const [refreshSkillIds, setRefreshSkillIds] = useState<string[]>([]);
  const [skillsRefresh, setSkillsRefresh] = useState(0);
  const [celebrateSkillIds, setCelebrateSkillIds] = useState<string[]>([]);
  const streakDataRef = useRef<DashboardStreakSummary | null>(null);

  const refreshStreaks = useCallback(
    async (affectedSkillIds?: string[]) => {
      try {
        const result = await streaks.getDashboardSummary();
        if (!result.ok) return;
        const previous = streakDataRef.current;
        streakDataRef.current = result.value;
        if (affectedSkillIds) {
          const targets = celebrationTargets(previous, result.value, affectedSkillIds);
          setCelebrateSkillIds(targets.skillIds);
        }
      } catch {
        return;
      }
    },
    [streaks],
  );

  useEffect(() => {
    void refreshStreaks();
  }, [refreshStreaks]);

  const handleSessionMutation = (mutation: SessionMutation) => {
    if (mutation.status === "succeeded") {
      const skillIds = [...new Set(mutation.skillIds)];
      setRefreshSkillIds(skillIds);
      setSkillsRefresh((value) => value + 1);
      void refreshStreaks(skillIds);
    }
  };

  return (
    <div className="w-full px-4 py-6 sm:px-5 sm:py-10">
      <h1 className="mb-8 font-[family-name:var(--font-heading)] text-3xl font-bold leading-[var(--leading-snug)]">
        Dashboard
      </h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2 [&>section]:h-full">
          <SkillsOverview
            adapter={skills}
            celebrateSkillIds={celebrateSkillIds}
            onSkillsChange={setSkillData}
            refreshKey={skillsRefresh}
            refreshSkillIds={refreshSkillIds}
            title="Skills"
          />
        </div>
        <div className="min-w-0 [&>section]:h-full">
          <SessionsView
            contract={sessions}
            defaultContext={defaultSessionContext}
            onMutation={handleSessionMutation}
            skills={skillData.map(({ summary: _summary, ...skill }) => skill)}
          />
        </div>
      </div>
    </div>
  );
}
