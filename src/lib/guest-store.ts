import { DEMO_COOKIE, setCookie } from "./cookies";
import type { Data } from "./data";
import { toDay } from "./dates";
import { readStored, store } from "./storage";

// The demo lives in sessionStorage: it survives a reload and ends with the tab.
export const DATA_KEY = "skilltrack:guest";
const CLAIM_KEY = "skilltrack:guest-claim";

type Saved = Data & { savedOn?: string };

function parse(text: string | null): Saved | null {
  try {
    return JSON.parse(text ?? "null");
  } catch {
    return null;
  }
}

const write = (key: string, value: Saved) => store("session", key, JSON.stringify(value));

export function writeGuest(practice: Data) {
  const savedOn = toDay(new Date());
  write(DATA_KEY, { ...practice, savedOn });
  setCookie(DEMO_COOKIE, savedOn); // the server stops sending the untouched demo
}

const read = (key: string) => parse(readStored("session", key));

/** Yesterday's demo starts over, so a phone tab left open never shows a broken streak. */
export function readGuest(text = readStored("session", DATA_KEY)): Data | null {
  const saved = parse(text);
  return saved?.savedOn === toDay(new Date()) ? saved : null;
}

/**
 * What a guest added themselves, ready for a new account: their skills and
 * sessions, plus any sample skill they logged against. Sample sessions stay behind.
 */
export function ownPractice({ skills, sessions }: Data): Data {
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

export const clearClaim = () => store("session", CLAIM_KEY, null);
