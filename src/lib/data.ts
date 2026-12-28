"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { applyAll, type Change, describe, keepUnsaved, readUnsaved, replaces, send } from "./changes";
import { clearClaim, readClaim } from "./guest-store";
import { report } from "./report";
import { PATIENCE, PRACTICE_PATH, save } from "./save";
import { showTheme, type Theme } from "./theme";
import { endTimer, type Timer } from "./timer";

export type Skill = {
  id: string;
  name: string;
  color: string;
  goal_type: "weekly" | "total" | null;
  goal_hours: number | null;
  created_at: string;
};

export type Session = {
  id: string;
  skill_id: string;
  duration_minutes: number;
  practiced_on: string;
  notes: string | null;
  created_at: string;
};

export type SkillInput = Omit<Skill, "id" | "created_at">;
export type SessionInput = Omit<Session, "id" | "created_at">;

export type Data = { skills: Skill[]; sessions: Session[] };

/** Everything the dashboard shows for a signed-in person. */
export type Practice = Data & { /** The account. */ id: string; name: string; theme: Theme | null };

/** Null when nobody is signed in. */
async function fetchPractice(): Promise<Practice | null> {
  const response = await fetch(PRACTICE_PATH, { signal: AbortSignal.timeout(PATIENCE) });
  if (!response.ok) throw new Error(`practice answered ${response.status}`);
  return response.json();
}

/** After signing up, saves what the guest had logged. The rows have fixed ids, so a retry adds nothing twice. */
async function importGuestPractice() {
  const claim = readClaim();
  if (!claim) return;
  await save("POST", "skills?on_conflict=id", claim.skills, "resolution=ignore-duplicates");
  await save("POST", "sessions?on_conflict=id", claim.sessions, "resolution=ignore-duplicates");
  clearClaim();
}

/** Changes that didn't reach the database, kept until the person decides. */
type Unsaved = { message: string; retry: () => void; discard: () => void };

export type Tracker = Data & {
  status: "loading" | "ready" | "failed" | "signed-out";
  unsaved: Unsaved | null;
  /** Timers whose session is still being saved. A closed tab brings them back. */
  finishing: Timer[];
  reload: () => void;
  // Each shows its result right away.
  saveSkill: (input: SkillInput, id?: string) => void;
  deleteSkill: (id: string) => void;
  /** With the timer it came from, which ends once the session is saved. */
  saveSession: (input: SessionInput, id?: string, timer?: Timer) => void;
  deleteSession: (id: string) => void;
};

type Entry = { change: Change; state: "waiting" | "failed" | "saved" }; // saved: in the database, but not yet in `stored`

/**
 * The screen shows what the database last returned, plus the changes still on their way.
 * A change that fails is taken off the screen and offered for another try.
 * `first` came with the page; null if it could not be read.
 */
export function useTracker(first: Practice | null): Tracker & { name: string } {
  const [stored, setStored] = useState<Practice>(first ?? { id: "", name: "", skills: [], sessions: [], theme: null });
  const [entries, setEntries] = useState<Entry[]>([]);
  const [status, setStatus] = useState<Tracker["status"]>(first ? "ready" : "failed");
  const latest = useRef(entries); // the same list, for code that runs between renders
  const account = useRef("");
  const latestLoad = useRef(0);
  const queue = useRef(Promise.resolve());

  const failed = useMemo(() => entries.filter((e) => e.state === "failed").map((e) => e.change), [entries]);
  const { skills, sessions } = useMemo(
    () => applyAll(entries.filter((e) => e.state !== "failed").map((e) => e.change), stored),
    [stored, entries],
  );

  const update = useCallback((next: Entry[]) => {
    latest.current = next;
    setEntries(next);
    if (account.current) keepUnsaved(account.current, next.filter((e) => e.state !== "saved").map((e) => e.change));
  }, []);

  const load = useCallback(async () => {
    const thisLoad = ++latestLoad.current;
    const included = new Set(latest.current.filter((e) => e.state === "saved").map((e) => e.change));
    try {
      await importGuestPractice();
      const practice = await fetchPractice();
      if (thisLoad !== latestLoad.current) return; // a newer one is on its way
      if (!practice) return setStatus("signed-out");
      setStored(practice);
      update(latest.current.filter((e) => !included.has(e.change)));
      setStatus("ready");
    } catch (cause) {
      report(cause, "load practice");
      // once there is something on screen, a failed refresh keeps it
      if (thisLoad === latestLoad.current) setStatus((current) => (current === "ready" ? "ready" : "failed"));
    }
  }, [update]);

  const attempt = useCallback(async (change: Change) => {
    try {
      await send(change);
      update(latest.current.map((e) => (e.change === change ? { change, state: "saved" } : e)));
      if (change.timer) endTimer(change.timer);
    } catch (cause) {
      report(cause, describe(change));
      const place = latest.current.findIndex((e) => e.change === change);
      if (latest.current.slice(place + 1).some((e) => replaces(e.change, change))) {
        update(latest.current.filter((e) => e.change !== change));
        if (change.timer) endTimer(change.timer);
      } else {
        update(latest.current.map((e) => (e.change === change ? { change, state: "failed" } : e)));
      }
    }
    void load();
  }, [load, update]);

  const run = useCallback((change: Change) => {
    // a change that failed earlier must not come back over this one on a second try
    const replaced = latest.current.filter((e) => e.state === "failed" && replaces(change, e.change));
    update([...latest.current.filter((e) => !replaced.includes(e)), { change, state: "waiting" }]);
    replaced.forEach((e) => e.change.timer && endTimer(e.change.timer));
    // one at a time and in order: a session may belong to a skill that is still being added
    queue.current = queue.current.then(() => attempt(change));
  }, [attempt, update]);

  // once it is known whose practice this is: what didn't get saved before a reload or signing in again
  useLayoutEffect(() => {
    if (!stored.id || account.current) return;
    account.current = stored.id;
    readUnsaved(stored.id).forEach(run);
  }, [stored.id, run]);

  // someone who just signed up from the demo: hold the page until what they logged is in it
  useLayoutEffect(() => {
    if (!readClaim()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- before the first paint, from storage the server can't see
    setStatus("loading");
    void load();
  }, [load]);

  const theme = first?.theme;
  useEffect(() => {
    if (theme) showTheme(theme); // chosen on another device
  }, [theme]);

  useEffect(() => {
    // pick up changes made in other tabs
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  const leaving = status === "signed-out"; // to sign in again, which brings the changes back
  useEffect(() => {
    if (entries.length === 0 || leaving) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current.some((e) => e.state !== "saved")) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [entries, leaving]);

  const dropFailed = () => update(latest.current.filter((e) => e.state !== "failed"));
  const unsaved = failed.length > 0
    ? {
        message: `Couldn't ${failed.length === 1 ? describe(failed[0]) : `save ${failed.length} changes`}.`,
        retry: () => {
          dropFailed();
          failed.forEach(run);
        },
        discard: () => {
          dropFailed();
          failed.forEach((change) => change.timer && endTimer(change.timer));
        },
      }
    : null;

  /** New rows get their id here, so they can be used before they are saved. */
  const target = (existing?: string) => ({
    id: existing ?? crypto.randomUUID(),
    at: new Date().toISOString(),
    isNew: !existing || latest.current.some((e) => e.change.id === existing && e.change.isNew && e.state !== "saved"),
  });

  return {
    name: stored.name,
    skills,
    sessions,
    status,
    unsaved,
    finishing: entries.flatMap((e) => e.change.timer ?? []),
    reload: load,
    saveSkill: (input, id) => run({ kind: "skill", input, ...target(id) }),
    deleteSkill: (id) => run({ kind: "skill", input: null, ...target(id) }),
    saveSession: (input, id, timer) => run({ kind: "session", input, timer, ...target(id) }),
    deleteSession: (id) => run({ kind: "session", input: null, ...target(id) }),
  };
}
