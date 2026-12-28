import type { Session, Skill } from "./data";
import { addDays, mondayOf } from "./dates";

export const total = (sessions: Session[]) => sessions.reduce((sum, s) => sum + s.duration_minutes, 0);
export const ofSkill = (sessions: Session[], id: string) => sessions.filter((s) => s.skill_id === id);
export const onDay = (sessions: Session[], day: string) => sessions.filter((s) => s.practiced_on === day);
/** Both days included. */
export const between = (sessions: Session[], from: string, to: string) => sessions.filter((s) => s.practiced_on >= from && s.practiced_on <= to);
export function thisWeek(sessions: Session[], today: string) {
  const monday = mondayOf(today);
  return sessions.filter((s) => s.practiced_on >= monday);
}
export const lastWeek = (sessions: Session[], today: string) => between(sessions, addDays(mondayOf(today), -7), addDays(mondayOf(today), -1));

/** The days with practice. */
export const daysOf = (sessions: Session[]) => new Set(sessions.map((s) => s.practiced_on));
// these two need at least one session
export const firstDay = (sessions: Session[]) => sessions.map((s) => s.practiced_on).reduce((first, day) => (day < first ? day : first));
export const lastDay = (sessions: Session[]) => sessions.map((s) => s.practiced_on).reduce((last, day) => (day > last ? day : last));

/** The time each skill got, without the skills that got none. */
export const bySkill = (skills: Skill[], sessions: Session[]) =>
  skills.map((skill) => ({ skill, minutes: total(ofSkill(sessions, skill.id)) })).filter(({ minutes }) => minutes > 0);

export const MILESTONES = [50, 100]; // hours of one skill
/** The highest milestone passed on the way from one total to another, in minutes. */
export const milestoneBetween = (before: number, after: number) => MILESTONES.findLast((hours) => before < hours * 60 && after >= hours * 60);

export const newestFirst = (a: Session, b: Session) =>
  b.practiced_on.localeCompare(a.practiced_on) || b.created_at.localeCompare(a.created_at);
export const LEVELS = ["bg-heatmap-empty", "bg-heatmap-light", "bg-heatmap-medium", "bg-heatmap-heavy"];
export const level = (minutes: number) => (minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : 3);
