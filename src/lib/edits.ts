import type { Session, SessionInput, Skill, SkillInput } from "./data";
import { newestFirst } from "./stats";

// What each change does to the data on screen. Applying one twice is the same as once,
// so it doesn't matter whether freshly loaded data already includes it.
type Data = { skills: Skill[]; sessions: Session[] };
export type Edit = (data: Data) => Data;

/** Puts the row in place of the one with its id, which keeps its creation date, or adds it at the end. */
function put<Row extends { id: string; created_at: string }>(rows: Row[], row: Row) {
  if (!rows.some((r) => r.id === row.id)) return [...rows, row];
  return rows.map((r) => (r.id === row.id ? { ...row, created_at: r.created_at } : r));
}

export function putSkill(input: SkillInput, id: string): Edit {
  const skill = { ...input, id, created_at: new Date().toISOString() };
  return ({ skills, sessions }) => ({ sessions, skills: put(skills, skill) });
}

export function putSession(input: SessionInput, id: string): Edit {
  const session = { ...input, id, created_at: new Date().toISOString() };
  return ({ skills, sessions }) => ({ skills, sessions: put(sessions, session).sort(newestFirst) });
}

export const removeSkill = (id: string): Edit => ({ skills, sessions }) => ({
  skills: skills.filter((s) => s.id !== id),
  sessions: sessions.filter((s) => s.skill_id !== id),
});

export const removeSession = (id: string): Edit => ({ skills, sessions }) => ({
  skills,
  sessions: sessions.filter((s) => s.id !== id),
});
