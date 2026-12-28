"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type Edit, putSession, putSkill, removeSession, removeSkill } from "./edits";
import { clearClaim, readClaim } from "./guest-store";
import { report } from "./report";
import { PRACTICE_PATH, save } from "./save";
import { showTheme, type Theme } from "./theme";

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
export type Practice = Data & { name: string; theme: Theme | null };

/** Null when nobody is signed in. */
async function fetchPractice(): Promise<Practice | null> {
  const response = await fetch(PRACTICE_PATH);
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
  reload: () => void;
  // Each shows its result right away.
  saveSkill: (input: SkillInput, id?: string) => void;
  deleteSkill: (id: string) => void;
  /** Resolves once the session is in the database, or its failure has been discarded. */
  saveSession: (input: SessionInput, id?: string) => Promise<void>;
  deleteSession: (id: string) => void;
};

type Change = {
  edit: Edit;
  send: () => Promise<void>;
  /** "save your session", for the message if it fails */
  what: string;
  done?: () => void;
};

/**
 * The screen shows what the database last returned, plus the changes still on their way.
 * A change that fails is taken off the screen and offered for another try.
 * `first` came with the page; null if it could not be read.
 */
export function useTracker(first: Practice | null): Tracker & { name: string } {
  const [stored, setStored] = useState(first ?? { name: "", skills: [], sessions: [], theme: null });
  const [pending, setPending] = useState<Change[]>([]);
  const [failed, setFailed] = useState<Change[]>([]);
  const [status, setStatus] = useState<Tracker["status"]>(first ? "ready" : "failed");
  const latestLoad = useRef(0);
  const saved = useRef(new Set<Change>()); // in the database, but not yet in `stored`
  const queue = useRef(Promise.resolve());

  const { skills, sessions } = useMemo(() => pending.reduce<Data>((data, { edit }) => edit(data), stored), [stored, pending]);

  const load = useCallback(async () => {
    const thisLoad = ++latestLoad.current;
    const included = new Set(saved.current);
    try {
      await importGuestPractice();
      const practice = await fetchPractice();
      if (thisLoad !== latestLoad.current) return; // a newer one is on its way
      if (!practice) return setStatus("signed-out");
      setStored(practice);
      setPending((changes) => changes.filter((change) => !included.has(change)));
      included.forEach((change) => saved.current.delete(change));
      setStatus("ready");
    } catch (cause) {
      report(cause, "load practice");
      // once there is something on screen, a failed refresh keeps it
      if (thisLoad === latestLoad.current) setStatus((current) => (current === "ready" ? "ready" : "failed"));
    }
  }, []);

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

  async function send(change: Change) {
    try {
      await change.send();
      saved.current.add(change);
      change.done?.();
    } catch (cause) {
      report(cause, change.what);
      setPending((changes) => changes.filter((c) => c !== change));
      setFailed((changes) => [...changes, change]);
    }
    void load();
  }

  function run(change: Change) {
    setPending((changes) => [...changes, change]);
    // one at a time and in order: a session may belong to a skill that is still being added
    queue.current = queue.current.then(() => send(change));
  }

  useEffect(() => {
    if (pending.length === 0 && failed.length === 0) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (failed.length > 0 || pending.some((change) => !saved.current.has(change))) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending, failed]);

  const unsaved = failed.length > 0
    ? {
        message: `Couldn't ${failed.length === 1 ? failed[0].what : `save ${failed.length} changes`}.`,
        retry: () => {
          setFailed([]);
          failed.forEach(run);
        },
        discard: () => {
          setFailed([]);
          failed.forEach((change) => change.done?.());
        },
      }
    : null;

  // New rows get their id here, so they can be used before they are saved, and a second
  // try after a lost answer overwrites the row instead of adding it twice.
  return {
    name: stored.name,
    skills,
    sessions,
    status,
    unsaved,
    reload: load,
    saveSkill: (input, existing) => {
      const id = existing ?? crypto.randomUUID();
      run({
        what: "save your skill",
        edit: putSkill(input, id),
        send: () => (existing ? save("PATCH", `skills?id=eq.${id}`, input) : save("POST", "skills?on_conflict=id", { ...input, id })),
      });
    },
    deleteSkill: (id) => run({ what: "delete the skill", edit: removeSkill(id), send: () => save("DELETE", `skills?id=eq.${id}`) }),
    saveSession: (input, existing) =>
      new Promise((done) => {
        const id = existing ?? crypto.randomUUID();
        run({
          what: "save your session",
          edit: putSession(input, id),
          send: () =>
            existing
              ? save("PATCH", `sessions?id=eq.${id}`, { ...input, updated_at: new Date().toISOString() })
              : save("POST", "sessions?on_conflict=id", { ...input, id }),
          done,
        });
      }),
    deleteSession: (id) => run({ what: "delete the session", edit: removeSession(id), send: () => save("DELETE", `sessions?id=eq.${id}`) }),
  };
}
