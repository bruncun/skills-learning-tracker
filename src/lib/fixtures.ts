import type { Session, Skill } from "./data";

// Made-up rows for tests. A test gives only what it is about.

export const aSkill = (own: Partial<Skill> = {}): Skill => ({ id: "a", name: own.id ?? "a", color: "#059669", goal_type: null, goal_hours: null, created_at: "", ...own });

export const aSession = (own: Partial<Session> = {}): Session => {
  const session = { id: "", skill_id: "a", duration_minutes: 30, practiced_on: "2026-03-19", notes: null, created_at: "", ...own };
  return { ...session, id: session.id || `${session.skill_id} ${session.practiced_on} ${session.duration_minutes}` };
};
