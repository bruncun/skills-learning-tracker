"use client";

import { useState } from "react";

import { SessionsView, type SessionMutation } from "@/features/sessions/sessions-view";
import { SkillsOverview } from "@/features/skills/skills-overview";
import type { SkillsContract, SkillWithSummary } from "@/features/skills/domain";
import type { SessionsContract } from "@/features/sessions/domain";

/** Coordinates dashboard feature contracts without sharing feature state. */
export function DashboardScreen({
  sessions,
  skills,
}: Readonly<{ sessions: SessionsContract; skills: SkillsContract }>) {
  const [skillData, setSkillData] = useState<SkillWithSummary[]>([]);
  const [refreshSkillIds, setRefreshSkillIds] = useState<string[]>([]);
  const [skillsRefresh, setSkillsRefresh] = useState(0);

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

/** @deprecated Use DashboardScreen for new dashboard entry points. */
export const DashboardClient = DashboardScreen;
