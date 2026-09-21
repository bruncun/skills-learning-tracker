export type HeatmapIntensity = "none" | "low" | "medium" | "high" | "very-high";
export type HeatmapDayState = "future" | "empty" | "active";

export type HeatmapQuery = {
  /** Inclusive ISO local date. */
  startDate: string;
  /** Inclusive ISO local date. */
  endDate: string;
  /** When omitted, activity from every skill is included. */
  skillId?: string;
};

export type HeatmapSkill = { id: string; name: string; color: string };

export type DailySkillActivity = {
  date: string;
  skill: HeatmapSkill;
  totalMinutes: number;
  sessionCount: number;
};

export type HeatmapDay = {
  date: string;
  totalMinutes: number;
  sessionCount: number;
  skills: DailySkillActivity[];
  intensity: HeatmapIntensity;
  state: HeatmapDayState;
  isFuture: boolean;
  detailText: string;
};

export type HeatmapDataset = {
  query: HeatmapQuery;
  days: HeatmapDay[];
  activeDayCount: number;
  summaryText: string;
};

export type HeatmapFailure = { ok: false; message: string };
export type HeatmapResult<T> = { ok: true; value: T } | HeatmapFailure;

export type HeatmapContract = {
  listActivity(query: HeatmapQuery): Promise<HeatmapResult<DailySkillActivity[]>>;
};

function localDate(now: Date, timezone: string): string {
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

function dateFromIso(value: string): Date {
  return new Date(`${value}T12:00:00.000Z`);
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(value: string, days: number): string {
  const date = dateFromIso(value);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate(date);
}

function firstOfMonth(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

function addMonths(value: string, months: number): string {
  const date = dateFromIso(firstOfMonth(value));
  date.setUTCMonth(date.getUTCMonth() + months);
  return isoDate(date);
}

export function desktopHeatmapQuery(now: Date, timezone: string): HeatmapQuery {
  const endDate = localDate(now, timezone);
  return { startDate: addMonths(endDate, -5), endDate };
}

export function mobileHeatmapQuery(now: Date, timezone: string): HeatmapQuery {
  const endDate = localDate(now, timezone);
  return { startDate: addDays(endDate, -90), endDate };
}

export function intensityForMinutes(minutes: number): HeatmapIntensity {
  if (minutes <= 0) return "none";
  if (minutes < 30) return "low";
  if (minutes < 60) return "medium";
  if (minutes < 120) return "high";
  return "very-high";
}

function listDates(query: HeatmapQuery): string[] {
  const dates: string[] = [];
  for (let date = query.startDate; date <= query.endDate; date = addDays(date, 1)) dates.push(date);
  return dates;
}

function plural(value: number, word: string): string {
  return `${value} ${word}${value === 1 ? "" : "s"}`;
}

export function heatmapDayDetail(day: Omit<HeatmapDay, "detailText">): string {
  if (day.isFuture) return `${day.date}: future date.`;
  if (!day.totalMinutes) return `${day.date}: no activity.`;
  const skills = day.skills.map((activity) => activity.skill.name).join(", ");
  return `${day.date}: ${plural(day.totalMinutes, "minute")} across ${plural(day.sessionCount, "session")} for ${skills}.`;
}

export function buildHeatmapDataset(
  query: HeatmapQuery,
  activity: Iterable<DailySkillActivity>,
  now: Date,
  timezone: string,
): HeatmapDataset {
  const today = localDate(now, timezone);
  const byDate = new Map<string, DailySkillActivity[]>();
  for (const item of activity) {
    if (item.date < query.startDate || item.date > query.endDate) continue;
    if (query.skillId && item.skill.id !== query.skillId) continue;
    byDate.set(item.date, [...(byDate.get(item.date) ?? []), item]);
  }
  const days = listDates(query).map((date) => {
    const skills = (byDate.get(date) ?? []).toSorted((left, right) =>
      left.skill.name.localeCompare(right.skill.name),
    );
    const totalMinutes = skills.reduce((total, item) => total + item.totalMinutes, 0);
    const sessionCount = skills.reduce((total, item) => total + item.sessionCount, 0);
    const isFuture = date > today;
    const base = {
      date,
      totalMinutes,
      sessionCount,
      skills,
      intensity: intensityForMinutes(totalMinutes),
      state: isFuture ? "future" : totalMinutes ? "active" : "empty",
      isFuture,
    } satisfies Omit<HeatmapDay, "detailText">;
    return { ...base, detailText: heatmapDayDetail(base) };
  });
  const activeDayCount = days.filter((day) => day.state === "active").length;
  const totalMinutes = days.reduce((total, day) => total + day.totalMinutes, 0);
  return {
    query,
    days,
    activeDayCount,
    summaryText: `Activity from ${query.startDate} through ${query.endDate}: ${plural(activeDayCount, "active day")} and ${plural(totalMinutes, "minute")}.`,
  };
}
