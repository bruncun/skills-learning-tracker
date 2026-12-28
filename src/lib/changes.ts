import { useMemo } from "react";
import type { Data, SessionInput, SkillInput, Tracker } from "./data";
import { save } from "./save";
import { newestFirst } from "./stats";
import { readStored, store } from "./storage";
import type { Timer } from "./timer";

/** Something the person changed that still has to reach the database. Plain data, so it can be kept through a reload. */
export type Change = {
  id: string;
  /** When it was made. */
  at: string;
  /** The row isn't in the database yet. */
  isNew: boolean;
  /** The timer this session came from. It ends once the session is saved or let go. */
  timer?: Timer;
} & ({ kind: "skill"; input: SkillInput | null } | { kind: "session"; input: SessionInput | null }); // null removes it

/** Puts the row in place of the one with its id, which keeps its creation date, or adds it at the end. */
function put<Row extends { id: string; created_at: string }>(rows: Row[], row: Row) {
  if (!rows.some((r) => r.id === row.id)) return [...rows, row];
  return rows.map((r) => (r.id === row.id ? { ...row, created_at: r.created_at } : r));
}

/**
 * The data on screen with this change in it. Doing that twice is the same as once, so it
 * doesn't matter whether freshly loaded data already includes it.
 */
export function apply({ skills, sessions }: Data, { kind, id, at, input }: Change): Data {
  if (kind === "session") {
    return { skills, sessions: input ? put(sessions, { ...input, id, created_at: at }).sort(newestFirst) : sessions.filter((s) => s.id !== id) };
  }
  if (input) return { sessions, skills: put(skills, { ...input, id, created_at: at }) };
  return { skills: skills.filter((s) => s.id !== id), sessions: sessions.filter((s) => s.skill_id !== id) };
}

/** The ways to change something. New rows get their id here, so they can be used before they are saved. */
export function useChanges(run: (change: Change) => void) {
  return useMemo((): Pick<Tracker, "saveSkill" | "deleteSkill" | "saveSession" | "deleteSession"> => {
    const target = (id?: string) => ({ id: id ?? crypto.randomUUID(), at: new Date().toISOString(), isNew: !id });
    return {
      saveSkill: (input, id) => run({ kind: "skill", input, ...target(id) }),
      deleteSkill: (id) => run({ kind: "skill", input: null, ...target(id) }),
      saveSession: (input, id, timer) => run({ kind: "session", input, timer, ...target(id) }),
      deleteSession: (id) => run({ kind: "session", input: null, ...target(id) }),
    };
  }, [run]);
}

export function send({ kind, id, input, isNew }: Change) {
  const table = `${kind}s`;
  if (!input) return save("DELETE", `${table}?id=eq.${id}`);
  // the id was made here, so a second try after a lost answer overwrites the row instead of adding it twice
  if (isNew) return save("POST", `${table}?on_conflict=id`, { ...input, id });
  return save("PATCH", `${table}?id=eq.${id}`, kind === "session" ? { ...input, updated_at: new Date().toISOString() } : input);
}

/** "save your session", for the message if it fails */
export const describe = ({ kind, input }: Change) => (input ? `save your ${kind}` : `delete the ${kind}`);

/** Whether the older change no longer matters, so sending it late would undo the newer one. */
export const replaces = (newer: Change, older: Change) =>
  newer.id === older.id || (newer.kind === "skill" && !newer.input && older.kind === "session" && older.input?.skill_id === newer.id);

// Unsaved changes stay in this tab through a reload or signing in again. They belong to
// one account: whoever signs in next must not get them.
const KEY = "skilltrack:unsaved";

export const keepUnsaved = (account: string, changes: Change[]) =>
  store("session", KEY, changes.length ? JSON.stringify({ account, changes }) : null);

export const forgetUnsaved = () => store("session", KEY, null);

export function readUnsaved(account: string): Change[] {
  try {
    const kept = JSON.parse(readStored("session", KEY) ?? "null");
    if (kept?.account === account) return kept.changes;
  } catch {
    // damaged, so there is nothing to bring back
  }
  forgetUnsaved();
  return [];
}
