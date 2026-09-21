"use client";

import { useState } from "react";

import { createFixtureSkillsAdapter } from "@/features/skills/fixture-adapter";
import {
  createFixtureSessionState,
  createFixtureSessionsAdapter,
} from "@/features/sessions/fixture-adapter";

import { DashboardScreen } from "./dashboard-client";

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
  };
}

/** Provides browser-only, ephemeral contracts for the guest dashboard. */
export function GuestDashboardClient() {
  const [contracts] = useState(createGuestDashboardContracts);
  return <DashboardScreen {...contracts} />;
}
