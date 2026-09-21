import type { OperationResult } from "@/features/skills/domain";

import {
  calculateDashboardStreakSummary,
  type DashboardStreakSummary,
  type StreakSession,
  type StreaksContract,
} from "./domain";

export type FixtureStreaksOptions = {
  failSummary?: boolean;
  now?: () => Date;
  sessions?: StreakSession[];
  skillIds?: string[];
  timezone?: string;
};

export function createFixtureStreaksAdapter(options: FixtureStreaksOptions = {}): StreaksContract {
  return {
    async getDashboardSummary(): Promise<OperationResult<DashboardStreakSummary>> {
      if (options.failSummary)
        return { ok: false, message: "Streaks are unavailable. Try again later." };
      return {
        ok: true,
        value: calculateDashboardStreakSummary(
          options.sessions ?? [],
          options.skillIds ?? [],
          (options.now ?? (() => new Date()))(),
          options.timezone,
        ),
      };
    },
  };
}
