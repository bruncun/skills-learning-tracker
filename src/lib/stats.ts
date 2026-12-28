import type { Session } from "./data";
import { mondayOf } from "./dates";

export const total = (sessions: Session[]) => sessions.reduce((sum, s) => sum + s.duration_minutes, 0);
export function thisWeek(sessions: Session[], today: string) {
  const monday = mondayOf(today);
  return sessions.filter((s) => s.practiced_on >= monday);
}

export const MILESTONES = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000]; // hours
/** The highest milestone passed on the way from one total to another, in minutes. */
export const milestoneBetween = (before: number, after: number) => MILESTONES.findLast((hours) => before < hours * 60 && after >= hours * 60);

export const newestFirst = (a: Session, b: Session) =>
  b.practiced_on.localeCompare(a.practiced_on) || b.created_at.localeCompare(a.created_at);
export const LEVELS = ["bg-heatmap-empty", "bg-heatmap-light", "bg-heatmap-medium", "bg-heatmap-heavy"];
export const level = (minutes: number) => (minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : 3);
