"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  SessionsView,
  type SessionDefaultContext,
  type SessionMutation,
} from "@/features/sessions/sessions-view";
import { SkillsOverview } from "@/features/skills/skills-overview";
import type { SkillsContract, SkillWithSummary } from "@/features/skills/domain";
import type { SessionsContract } from "@/features/sessions/domain";
import { StreakSummary } from "@/features/streaks/streak-summary";
import type { DashboardStreakSummary, StreaksContract } from "@/features/streaks/domain";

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
}: Readonly<{
  defaultSessionContext?: SessionDefaultContext;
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
  const streakDataRef = useRef<DashboardStreakSummary | null>(null);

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
        <SessionsView
          contract={sessions}
          defaultContext={defaultSessionContext}
          onMutation={handleSessionMutation}
          skills={skillData.map(({ summary: _summary, ...skill }) => skill)}
        />
      </div>
    </div>
  );
}
