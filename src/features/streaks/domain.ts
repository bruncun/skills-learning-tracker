import type { OperationResult } from "@/features/skills/domain";
import { addIsoLocalDays, isoLocalDateAtTimezone } from "@/lib/local-date";

export type StreakStatus = "active" | "at-risk" | "broken" | "none";

export function isStreakStatus(value: unknown): value is StreakStatus {
  return value === "active" || value === "at-risk" || value === "broken" || value === "none";
}

export type StreakMetrics = {
  currentDays: number;
  longestDays: number;
  status: StreakStatus;
};

export type DashboardStreakSummary = {
  bySkillId: Record<string, StreakMetrics>;
  overall: StreakMetrics;
};

export type StreaksContract = {
  getDashboardSummary(): Promise<OperationResult<DashboardStreakSummary>>;
};

export type StreakSession = { skillId: string; practiceDate: string };

export function calculateStreakMetrics(
  practiceDates: Iterable<string>,
  now: Date,
  timezone = "UTC",
): StreakMetrics {
  const dates = [...new Set(practiceDates)].toSorted().toReversed();
  if (!dates.length) return { currentDays: 0, longestDays: 0, status: "none" };

  let longestDays = 1;
  let runDays = 1;
  for (let index = 1; index < dates.length; index += 1) {
    if (addIsoLocalDays(dates[index - 1], -1) === dates[index]) runDays += 1;
    else runDays = 1;
    longestDays = Math.max(longestDays, runDays);
  }

  const today = isoLocalDateAtTimezone(now, timezone);
  const latest = dates[0];
  const status =
    latest === today ? "active" : latest === addIsoLocalDays(today, -1) ? "at-risk" : "broken";
  if (status === "broken") return { currentDays: 0, longestDays, status };

  let currentDays = 1;
  while (
    currentDays < dates.length &&
    addIsoLocalDays(dates[currentDays - 1], -1) === dates[currentDays]
  )
    currentDays += 1;
  return { currentDays, longestDays, status };
}

export function calculateDashboardStreakSummary(
  sessions: Iterable<StreakSession>,
  skillIds: Iterable<string>,
  now: Date,
  timezone = "UTC",
): DashboardStreakSummary {
  const datesBySkillId = new Map<string, string[]>();
  const overallDates: string[] = [];
  for (const session of sessions) {
    datesBySkillId.set(session.skillId, [
      ...(datesBySkillId.get(session.skillId) ?? []),
      session.practiceDate,
    ]);
    overallDates.push(session.practiceDate);
  }
  const bySkillId = Object.fromEntries(
    [...skillIds].map((skillId) => [
      skillId,
      calculateStreakMetrics(datesBySkillId.get(skillId) ?? [], now, timezone),
    ]),
  );
  return { bySkillId, overall: calculateStreakMetrics(overallDates, now, timezone) };
}
