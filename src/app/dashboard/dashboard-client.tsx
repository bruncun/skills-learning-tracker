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
import type { DashboardStreakSummary, StreaksContract } from "@/features/streaks/domain";
import { useSessionTimer } from "@/features/timer/session-timer";

export function increasedSkillStreaks(
  previous: DashboardStreakSummary | null,
  next: DashboardStreakSummary,
  affectedSkillIds: string[],
): string[] {
  if (!previous) return [];
  return [...new Set(affectedSkillIds)].filter((skillId) => {
    const before = previous.bySkillId[skillId];
    const after = next.bySkillId[skillId];
    return Boolean(
      before && after && after.status === "active" && after.currentDays > before.currentDays,
    );
  });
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
  const [celebrateSkillIds, setCelebrateSkillIds] = useState<string[]>([]);
  const streakDataRef = useRef<DashboardStreakSummary | null>(null);
  const { draft: timerDraft } = useSessionTimer();

  const refreshStreaks = useCallback(
    async (affectedSkillIds?: string[]) => {
      try {
        const result = await streaks.getDashboardSummary();
        if (!result.ok) return;
        const previous = streakDataRef.current;
        streakDataRef.current = result.value;
        if (affectedSkillIds) {
          setCelebrateSkillIds(increasedSkillStreaks(previous, result.value, affectedSkillIds));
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
            timerDraft={timerDraft}
          />
        </div>
      </div>
    </div>
  );
}
