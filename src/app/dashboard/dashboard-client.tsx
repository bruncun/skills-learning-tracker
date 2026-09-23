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
import { StreakSummary } from "@/features/streaks/streak-summary";
import type { DashboardStreakSummary, StreaksContract } from "@/features/streaks/domain";
import { HeatmapCalendar } from "@/features/heatmap/heatmap-calendar";
import {
  buildHeatmapDataset,
  type DailySkillActivity,
  type HeatmapContract,
  type HeatmapQuery,
} from "@/features/heatmap/domain";
import { addIsoLocalMonths } from "@/lib/local-date";
import { SessionTimer, useSessionTimer } from "@/features/timer/session-timer";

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

function DashboardHeatmap({
  context,
  contract,
  skills,
  mutation,
}: Readonly<{
  context: DashboardHeatmapContext;
  contract: HeatmapContract;
  skills: SkillWithSummary[];
  mutation: SessionMutation | null;
}>) {
  const [query, setQuery] = useState(() => desktopQueryForToday(context.today));
  const [activity, setActivity] = useState<DailySkillActivity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const retryRef = useRef<(() => Promise<void>) | null>(null);
  const queryRef = useRef(query);
  queryRef.current = query;

  const loadRange = useCallback(
    async (nextQuery: HeatmapQuery) => {
      setIsLoading(true);
      setError(null);
      const result = await contract.listActivity(nextQuery);
      if (!result.ok) {
        setError(result.message);
        setIsLoading(false);
        retryRef.current = () => loadRange(nextQuery);
        return;
      }
      setQuery(nextQuery);
      setActivity(result.value);
      setError(null);
      setIsLoading(false);
      retryRef.current = null;
    },
    [contract],
  );

  useEffect(() => {
    void loadRange(queryRef.current);
  }, [loadRange]);

  useEffect(() => {
    if (!mutation || mutation.status !== "succeeded") return;
    const currentQuery = queryRef.current;
    const queries = targetedRefreshQueries(currentQuery, mutation.activityKeys);
    if (!queries.length) return;
    const dates = queries.map((item) => item.startDate);

    const refresh = async () => {
      setError(null);
      const results = await Promise.all(
        queries.map((nextQuery) => contract.listActivity(nextQuery)),
      );
      const failure = results.find((result) => !result.ok);
      if (failure && !failure.ok) {
        setError(failure.message);
        retryRef.current = refresh;
        return;
      }
      const replacement = results.flatMap((result) => (result.ok ? result.value : []));
      setActivity((current) => replaceActivityForDates(current, dates, replacement));
      retryRef.current = null;
    };
    void refresh();
  }, [contract, mutation]);

  const dataset = buildHeatmapDataset(query, activity, new Date(), context.timezone);
  return (
    <HeatmapCalendar
      dataset={dataset}
      error={error ?? undefined}
      isLoading={isLoading}
      onQueryChange={(nextQuery) => void loadRange(nextQuery)}
      onRetry={() => void retryRef.current?.()}
      skills={skills.map(({ id, name, color }) => ({ id, name, color }))}
    />
  );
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
  heatmap,
  heatmapContext,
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
  const [streakData, setStreakData] = useState<DashboardStreakSummary | null>(null);
  const [streakError, setStreakError] = useState<string | null>(null);
  const [celebrateOverall, setCelebrateOverall] = useState(false);
  const [celebrateSkillIds, setCelebrateSkillIds] = useState<string[]>([]);
  const [sessionMutation, setSessionMutation] = useState<SessionMutation | null>(null);
  const streakDataRef = useRef<DashboardStreakSummary | null>(null);
  const { draft: timerDraft } = useSessionTimer();

  const refreshStreaks = useCallback(
    async (affectedSkillIds?: string[]) => {
      try {
        const result = await streaks.getDashboardSummary();
        if (!result.ok) {
          setStreakError(result.message);
          return;
        }
        const previous = streakDataRef.current;
        streakDataRef.current = result.value;
        setStreakData(result.value);
        setStreakError(null);
        if (affectedSkillIds) {
          const targets = celebrationTargets(previous, result.value, affectedSkillIds);
          setCelebrateOverall(targets.overall);
          setCelebrateSkillIds(targets.skillIds);
        }
      } catch {
        setStreakError("Streaks are unavailable. Try again later.");
      }
    },
    [streaks],
  );

  useEffect(() => {
    void refreshStreaks();
  }, [refreshStreaks]);

  const handleSessionMutation = (mutation: SessionMutation) => {
    setSessionMutation(mutation);
    if (mutation.status === "succeeded") {
      const skillIds = [...new Set(mutation.skillIds)];
      setRefreshSkillIds(skillIds);
      setSkillsRefresh((value) => value + 1);
      void refreshStreaks(skillIds);
    }
  };

  return (
    <div className="mx-auto w-full max-w-page px-4 py-6 sm:px-5 sm:py-10">
      <h1 className="mb-8 font-[family-name:var(--font-heading)] text-3xl font-bold leading-[var(--leading-snug)]">
        Dashboard
      </h1>
      <div className="grid gap-6">
        <SessionTimer skills={skillData.map(({ summary: _summary, ...skill }) => skill)} />
        {streakData ? (
          <section aria-label="Streak summary">
            <StreakSummary
              celebrate={celebrateOverall}
              metrics={streakData.overall}
              name="overall"
            />
          </section>
        ) : (
          <section aria-busy="true" aria-label="Streak summary">
            <span className="sr-only">Loading streak summary…</span>
            <div
              aria-hidden="true"
              className="h-36 animate-pulse rounded-[var(--radius-lg)] bg-[var(--color-bg-tertiary)]"
            />
          </section>
        )}
        {streakError ? (
          <section
            aria-label="Streak summary refresh error"
            className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
          >
            <p className="m-0 text-sm">{streakError}</p>
            <button
              className="mt-3 font-medium underline"
              onClick={() => {
                setStreakError(null);
                void refreshStreaks();
              }}
              type="button"
            >
              Try again
            </button>
          </section>
        ) : null}
        <SkillsOverview
          adapter={skills}
          celebrateSkillIds={celebrateSkillIds}
          onSkillsChange={setSkillData}
          refreshKey={skillsRefresh}
          refreshSkillIds={refreshSkillIds}
          title="Skills"
        />
        {heatmap && heatmapContext ? (
          <DashboardHeatmap
            context={heatmapContext}
            contract={heatmap}
            mutation={sessionMutation}
            skills={skillData}
          />
        ) : null}
        <SessionsView
          contract={sessions}
          defaultContext={defaultSessionContext}
          onMutation={handleSessionMutation}
          skills={skillData.map(({ summary: _summary, ...skill }) => skill)}
          timerDraft={timerDraft}
        />
      </div>
    </div>
  );
}
