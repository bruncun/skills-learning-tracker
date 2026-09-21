"use client";

import { useEffect, useState } from "react";

import { SessionsView, type SessionMutation } from "@/features/sessions/sessions-view";
import { SkillsOverview } from "@/features/skills/skills-overview";
import type { SkillsContract, SkillWithSummary } from "@/features/skills/domain";
import type { SessionsContract } from "@/features/sessions/domain";
import { StreakSummary } from "@/features/streaks/streak-summary";
import type { DashboardStreakSummary, StreaksContract } from "@/features/streaks/domain";

/** Coordinates dashboard feature contracts without sharing feature state. */
export function DashboardClient({
  sessions,
  skills,
  streaks,
}: Readonly<{ sessions: SessionsContract; skills: SkillsContract; streaks: StreaksContract }>) {
  const [skillData, setSkillData] = useState<SkillWithSummary[]>([]);
  const [refreshSkillIds, setRefreshSkillIds] = useState<string[]>([]);
  const [skillsRefresh, setSkillsRefresh] = useState(0);
  const [streakData, setStreakData] = useState<DashboardStreakSummary | null>(null);
  const [streakError, setStreakError] = useState<string | null>(null);
  const [streakRefresh, setStreakRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    void streaks
      .getDashboardSummary()
      .then((result) => {
        if (!active) return;
        if (result.ok) setStreakData(result.value);
        else setStreakError(result.message);
      })
      .catch(() => {
        if (active) setStreakError("Streaks are unavailable. Try again later.");
      });
    return () => {
      active = false;
    };
  }, [streaks, streakRefresh]);

  const handleSessionMutation = (mutation: SessionMutation) => {
    if (mutation.status === "succeeded") {
      setRefreshSkillIds(mutation.skillIds);
      setSkillsRefresh((value) => value + 1);
    }
  };

  return (
    <div className="mx-auto w-full max-w-page px-4 py-6 sm:px-5 sm:py-10">
      <h1 className="mb-8 font-[family-name:var(--font-heading)] text-3xl font-bold leading-[var(--leading-snug)]">
        Dashboard
      </h1>
      <div className="grid gap-6">
        {streakError ? (
          <section
            aria-label="Streak summary"
            className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
          >
            <p className="m-0 text-sm">{streakError}</p>
            <button
              className="mt-3 font-medium underline"
              onClick={() => {
                setStreakError(null);
                setStreakData(null);
                setStreakRefresh((value) => value + 1);
              }}
              type="button"
            >
              Try again
            </button>
          </section>
        ) : streakData ? (
          <section aria-label="Streak summary">
            <StreakSummary metrics={streakData.overall} name="overall" />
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
        <SkillsOverview
          adapter={skills}
          onSkillsChange={setSkillData}
          refreshKey={skillsRefresh}
          refreshSkillIds={refreshSkillIds}
          title="Skills"
        />
        <SessionsView
          contract={sessions}
          onMutation={handleSessionMutation}
          skills={skillData.map(({ summary: _summary, ...skill }) => skill)}
        />
      </div>
    </div>
  );
}
