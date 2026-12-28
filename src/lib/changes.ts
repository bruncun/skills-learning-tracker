import type { Data, SessionInput, SkillInput } from "./data";
import { type Edit, putSession, putSkill, removeSession, removeSkill } from "./edits";
import { save } from "./save";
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

/** What it does to the data on screen. */
export function editOf({ id, at, ...change }: Change): Edit {
  if (change.kind === "skill") return change.input ? putSkill(change.input, id, at) : removeSkill(id);
  return change.input ? putSession(change.input, id, at) : removeSession(id);
}

export const applyAll = (changes: Change[], data: Data) => changes.reduce((result, change) => editOf(change)(result), data);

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
