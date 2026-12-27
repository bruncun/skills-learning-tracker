"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Edit, putSession, putSkill, removeSession, removeSkill } from "./edits";
import { clearClaim, readClaim } from "./guest-store";
import { neon } from "./neon";
import { report } from "./report";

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

const PAGE = 1000;

// Read in pages so streaks and totals stay right past the API's row limit.
async function fetchSessions(): Promise<Session[]> {
  const rows: Session[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await neon
      .from("sessions")
      .select("id, skill_id, duration_minutes, practiced_on, notes, created_at")
      .order("practiced_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data as Session[]));
    if (data.length < PAGE) return rows;
  }
}

/** After signing up, saves what the guest had logged. The rows have fixed ids, so a retry adds nothing twice. */
async function importGuestPractice() {
  const claim = readClaim();
  if (!claim) return;
  const skills = await neon.from("skills").upsert(claim.skills, { onConflict: "id", ignoreDuplicates: true });
  if (skills.error) throw skills.error;
  const sessions = await neon.from("sessions").upsert(claim.sessions, { onConflict: "id", ignoreDuplicates: true });
  if (sessions.error) throw sessions.error;
  clearClaim();
}

/** Changes that didn't reach the database, kept until the person decides. */
export type Unsaved = { message: string; retry: () => void; discard: () => void };

export type Tracker = {
  skills: Skill[];
  sessions: Session[];
  status: "loading" | "ready" | "failed";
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
  send: () => PromiseLike<{ error: unknown }>;
  /** "save your session", for the message if it fails */
  what: string;
  done?: () => void;
};

/**
 * The screen shows what the database last returned, plus the changes still on their way.
 * A change that fails is taken off the screen and offered for another try.
 */
export function useTracker(): Tracker {
  const [stored, setStored] = useState<{ skills: Skill[]; sessions: Session[] }>({ skills: [], sessions: [] });
  const [pending, setPending] = useState<Change[]>([]);
  const [failed, setFailed] = useState<Change[]>([]);
  const [status, setStatus] = useState<Tracker["status"]>("loading");
  const latestLoad = useRef(0);
  const saved = useRef(new Set<Change>()); // in the database, but not yet in `stored`
  const queue = useRef(Promise.resolve());

  const { skills, sessions } = useMemo(() => pending.reduce((data, { edit }) => edit(data), stored), [stored, pending]);

  const load = useCallback(async () => {
    const thisLoad = ++latestLoad.current;
    const included = new Set(saved.current);
    try {
      await importGuestPractice();
      const [skillResult, sessionRows] = await Promise.all([
        neon.from("skills").select("id, name, color, goal_type, goal_hours, created_at").order("created_at"),
        fetchSessions(),
      ]);
      if (skillResult.error) throw skillResult.error;
      if (thisLoad !== latestLoad.current) return; // a newer one is on its way
      setStored({ skills: skillResult.data as Skill[], sessions: sessionRows });
      setPending((changes) => changes.filter((change) => !included.has(change)));
      included.forEach((change) => saved.current.delete(change));
      setStatus("ready");
    } catch (cause) {
      report(cause, "load practice");
      // once there is something on screen, a failed refresh keeps it
      if (thisLoad === latestLoad.current) setStatus((current) => (current === "ready" ? "ready" : "failed"));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the fetch resolves
    void load();
    // pick up changes made in other tabs
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  async function send(change: Change) {
    let ok = false;
    try {
      const { error: cause } = await change.send();
      if (cause) throw cause;
      ok = true;
    } catch (cause) {
      report(cause, change.what);
    }
    if (ok) {
      saved.current.add(change);
      change.done?.();
    } else {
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

  const unsent = pending.length > 0 || failed.length > 0;
  useEffect(() => {
    if (!unsent) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (failed.length > 0 || pending.some((change) => !saved.current.has(change))) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsent, pending, failed]);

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
        send: () =>
          existing
            ? neon.from("skills").update(input).eq("id", id)
            : neon.from("skills").upsert({ ...input, id }, { onConflict: "id" }),
      });
    },
    deleteSkill: (id) =>
      run({ what: "delete the skill", edit: removeSkill(id), send: () => neon.from("skills").delete().eq("id", id) }),
    saveSession: (input, existing) =>
      new Promise((done) => {
        const id = existing ?? crypto.randomUUID();
        run({
          what: "save your session",
          edit: putSession(input, id),
          send: () =>
            existing
              ? neon.from("sessions").update({ ...input, updated_at: new Date().toISOString() }).eq("id", id)
              : neon.from("sessions").upsert({ ...input, id }, { onConflict: "id" }),
          done,
        });
      }),
    deleteSession: (id) =>
      run({ what: "delete the session", edit: removeSession(id), send: () => neon.from("sessions").delete().eq("id", id) }),
  };
}
