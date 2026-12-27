import type { Session, Skill } from "./data";
import { toDay } from "./dates";

// The demo lives in sessionStorage: it survives a reload and ends with the tab.
const DATA_KEY = "skilltrack:guest";
const CLAIM_KEY = "skilltrack:guest-claim";

export type Practice = { skills: Skill[]; sessions: Session[]; savedOn?: string };

function read(key: string): Practice | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function write(key: string, value: Practice) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // without storage the demo still works until the page reloads
  }
}

export const writeGuest = (practice: Practice) => write(DATA_KEY, { ...practice, savedOn: toDay(new Date()) });

/** Yesterday's demo starts over, so a phone tab left open never shows a broken streak. */
export function readGuest(): Practice | null {
  const saved = read(DATA_KEY);
  return saved?.savedOn === toDay(new Date()) ? saved : null;
}

/**
 * What a guest added themselves, ready for a new account: their skills and
 * sessions, plus any sample skill they logged against. Sample sessions stay behind.
 */
export function ownPractice({ skills, sessions }: Practice): Practice {
  const added = sessions.filter((s) => !s.id.startsWith("s-"));
  const ids = new Map<string, string>();
  for (const { id } of skills) {
    if (!id.startsWith("skill-")) ids.set(id, id);
    else if (added.some((s) => s.skill_id === id)) ids.set(id, crypto.randomUUID());
  }
  return {
    skills: skills.filter((s) => ids.has(s.id)).map((s) => ({ ...s, id: ids.get(s.id)! })),
    sessions: added.map((s) => ({ ...s, skill_id: ids.get(s.skill_id)! })),
  };
}

/** Marks the guest's own practice to be saved to the account being created. */
export function claimGuestPractice() {
  const guest = readGuest();
  if (!guest) return;
  const own = ownPractice(guest);
  if (own.skills.length) write(CLAIM_KEY, own);
}

export const readClaim = () => read(CLAIM_KEY);

export function clearClaim() {
  try {
    sessionStorage.removeItem(CLAIM_KEY);
  } catch {}
}
