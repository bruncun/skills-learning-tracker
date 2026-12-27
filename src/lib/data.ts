"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clearClaim, readClaim } from "./guest-store";
import { PRACTICE_PATH } from "./neon-urls";
import { newestFirst } from "./stats";
import { report } from "./report";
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

/** What /api/practice answers for a signed-in person. */
export type Practice = { name: string; skills: Skill[]; sessions: Session[]; theme: Theme | null };

/** Null when nobody is signed in. */
async function fetchPractice(first: boolean): Promise<Practice | null> {
  // the page starts the plain address before this code arrives; later reads must not reuse that answer
  const response = await fetch(first ? PRACTICE_PATH : `${PRACTICE_PATH}?again`, { credentials: "include" });
  if (!response.ok) throw new Error(`practice answered ${response.status}`);
  return response.json();
}

// Only saving needs the database client, so it stays out of the dashboard's first download.
type Client = (typeof import("./neon"))["neon"];
const client = async () => (await import("./neon")).neon;

/** After signing up, saves what the guest had logged. The rows have fixed ids, so a retry adds nothing twice. */
async function importGuestPractice() {
  const claim = readClaim();
  if (!claim) return false;
  const neon = await client();
  const skills = await neon.from("skills").upsert(claim.skills, { onConflict: "id", ignoreDuplicates: true });
  if (skills.error) throw skills.error;
  const sessions = await neon.from("sessions").upsert(claim.sessions, { onConflict: "id", ignoreDuplicates: true });
  if (sessions.error) throw sessions.error;
  clearClaim();
  return true;
}

export type Tracker = {
  skills: Skill[];
  sessions: Session[];
  status: "loading" | "ready" | "failed" | "signed-out";
  error: string;
  reload: () => void;
  saveSkill: (input: SkillInput, id?: string) => Promise<boolean>;
  deleteSkill: (id: string) => Promise<boolean>;
  saveSession: (input: SessionInput, id?: string) => Promise<boolean>;
  deleteSession: (id: string) => Promise<boolean>;
};

export function useTracker(): Tracker & { name: string } {
  const [name, setName] = useState("");
  const [skills, setSkills] = useState<Skill[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [status, setStatus] = useState<Tracker["status"]>("loading");
  const [error, setError] = useState("");

  const latestLoad = useRef(0);

  /** Resolves to false when the data couldn't be fetched. */
  const load = useCallback(async () => {
    const thisLoad = ++latestLoad.current;
    try {
      let practice = await fetchPractice(thisLoad === 1);
      if (practice && (await importGuestPractice())) practice = await fetchPractice(false);
      if (thisLoad !== latestLoad.current) return true; // a newer load or a write has started since
      if (!practice) {
        setStatus("signed-out");
        return false;
      }
      setName(practice.name);
      setSkills(practice.skills);
      setSessions(practice.sessions);
      setStatus("ready");
      if (thisLoad === 1 && practice.theme) showTheme(practice.theme);
      return true;
    } catch (cause) {
      report(cause, "load practice");
      // once there is something on screen, a failed refresh keeps it (and any open form)
      if (thisLoad === latestLoad.current) setStatus((current) => (current === "ready" ? "ready" : "failed"));
      return false;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the fetch resolves
    void load();
    // pick up changes made in other tabs
    window.addEventListener("focus", load);
    // someone is about to do something: have the client ready for the first save
    const prepare = () => void client().catch(() => {});
    window.addEventListener("pointerdown", prepare, { once: true });
    window.addEventListener("keydown", prepare, { once: true });
    return () => {
      window.removeEventListener("focus", load);
      window.removeEventListener("pointerdown", prepare);
      window.removeEventListener("keydown", prepare);
    };
  }, [load]);

  /** Runs a write, reports failures, then reloads so the screen matches the database. */
  async function write(request: (neon: Client) => PromiseLike<{ error: unknown }>, failure: string, undo?: () => void) {
    latestLoad.current++; // a load already on its way would bring back the data from before this write
    setError("");
    let ok = false;
    try {
      const { error: cause } = await request(await client());
      if (cause) throw cause;
      ok = true;
    } catch (cause) {
      report(cause, failure.replace(/^Couldn't |\.$/g, ""));
    }
    if (!ok) {
      setError(`${failure} Check your connection and try again.`);
      undo?.();
    }
    if (!(await load()) && ok) setError("Your change was saved, but this page couldn't update. Reload to see it.");
    return ok;
  }

  return {
    name,
    skills,
    sessions,
    status,
    error,
    reload: load,
    saveSkill: (input: SkillInput, id?: string) =>
      write(
        (neon) => (id ? neon.from("skills").update(input).eq("id", id) : neon.from("skills").insert(input)),
        "Couldn't save your skill.",
      ),
    deleteSkill: (id: string) => write((neon) => neon.from("skills").delete().eq("id", id), "Couldn't delete the skill."),
    saveSession: (input: SessionInput, id?: string) => {
      // Optimistic: show it now, and take it back if the write fails.
      setSessions((current) => {
        const previous = current.find((s) => s.id === id);
        const next: Session = {
          ...input,
          id: id ?? crypto.randomUUID(),
          created_at: previous?.created_at ?? new Date().toISOString(),
        };
        return [...current.filter((s) => s.id !== id), next].sort(newestFirst);
      });
      return write(
        (neon) => id
          ? neon.from("sessions").update({ ...input, updated_at: new Date().toISOString() }).eq("id", id)
          : neon.from("sessions").insert(input),
        "Couldn't save your session.",
        () => setSessions(sessions),
      );
    },
    deleteSession: (id: string) => write((neon) => neon.from("sessions").delete().eq("id", id), "Couldn't delete the session."),
  };
}
