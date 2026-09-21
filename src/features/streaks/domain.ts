import type { OperationResult } from "@/features/skills/domain";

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

function dateAtTimezone(now: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: timezone,
    year: "numeric",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function previousDay(value: string): string {
  const date = new Date(`${value}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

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
    if (previousDay(dates[index - 1]) === dates[index]) runDays += 1;
    else runDays = 1;
    longestDays = Math.max(longestDays, runDays);
  }

  const today = dateAtTimezone(now, timezone);
  const latest = dates[0];
  const status = latest === today ? "active" : latest === previousDay(today) ? "at-risk" : "broken";
  if (status === "broken") return { currentDays: 0, longestDays, status };

  let currentDays = 1;
  while (currentDays < dates.length && previousDay(dates[currentDays - 1]) === dates[currentDays])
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
