"use client";

import { useState } from "react";

import { createFixtureSkillsAdapter } from "@/features/skills/fixture-adapter";
import { createFixtureStreaksAdapter } from "@/features/streaks/fixture-adapter";
import {
  createFixtureSessionState,
  createFixtureSessionsAdapter,
} from "@/features/sessions/fixture-adapter";

import { DashboardClient } from "./dashboard-client";

export function createGuestDashboardContracts() {
  const sessionState = createFixtureSessionState();
  return {
    skills: createFixtureSkillsAdapter({
      sessionSource: () =>
        sessionState.sessions.map(({ skillId, durationMinutes, practiceDate }) => ({
          skillId,
          durationMinutes,
          date: practiceDate,
        })),
    }),
    sessions: createFixtureSessionsAdapter({ state: sessionState }),
    streaks: createFixtureStreaksAdapter({
      skillIds: ["skill-1", "skill-2", "skill-3", "skill-4"],
      sessions: sessionState.sessions.map(({ skillId, practiceDate }) => ({
        skillId,
        practiceDate,
      })),
    }),
  };
}

/** Provides browser-only, ephemeral contracts for the guest dashboard. */
export function GuestDashboardClient() {
  const [contracts] = useState(createGuestDashboardContracts);
  return <DashboardClient {...contracts} />;
}
