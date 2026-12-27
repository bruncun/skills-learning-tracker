import type { Session } from "./data";

export const total = (sessions: Session[]) => sessions.reduce((sum, s) => sum + s.duration_minutes, 0);
export const newestFirst = (a: Session, b: Session) =>
  b.practiced_on.localeCompare(a.practiced_on) || b.created_at.localeCompare(a.created_at);
export const LEVELS = ["bg-heatmap-empty", "bg-heatmap-light", "bg-heatmap-medium", "bg-heatmap-heavy"];
export const level = (minutes: number) => (minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : 3);
