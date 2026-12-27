"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clearClaim, readClaim } from "./guest-store";
import { neon } from "./neon";
import { newestFirst } from "./stats";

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

export type Tracker = {
  skills: Skill[];
  sessions: Session[];
  status: "loading" | "ready" | "failed";
  error: string;
  reload: () => void;
  clearError: () => void;
  saveSkill: (input: SkillInput, id?: string) => Promise<boolean>;
  deleteSkill: (id: string) => Promise<boolean>;
  saveSession: (input: SessionInput, id?: string) => Promise<boolean>;
  deleteSession: (id: string) => Promise<boolean>;
};

export function useTracker(): Tracker {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [status, setStatus] = useState<Tracker["status"]>("loading");
  const [error, setError] = useState("");

  const latestLoad = useRef(0);

  /** Resolves to false when the data couldn't be fetched. */
  const load = useCallback(async () => {
    const thisLoad = ++latestLoad.current;
    try {
      await importGuestPractice();
      const [skillResult, sessionRows] = await Promise.all([
        neon.from("skills").select("id, name, color, goal_type, goal_hours, created_at").order("created_at"),
        fetchSessions(),
      ]);
      if (skillResult.error) throw skillResult.error;
      if (thisLoad !== latestLoad.current) return true; // a newer load or a write has started since
      setSkills(skillResult.data as Skill[]);
      setSessions(sessionRows);
      setStatus("ready");
      return true;
    } catch {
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
    return () => window.removeEventListener("focus", load);
  }, [load]);

  /** Runs a write, reports failures, then reloads so the screen matches the database. */
  async function write(request: PromiseLike<{ error: unknown }>, failure: string, undo?: () => void) {
    latestLoad.current++; // a load already on its way would bring back the data from before this write
    setError("");
    let ok = false;
    try {
      ok = !(await request).error;
    } catch {
      ok = false;
    }
    if (!ok) {
      setError(`${failure} Check your connection and try again.`);
      undo?.();
    }
    const refreshed = load().then((loaded) => {
      if (!loaded && ok) setError("Your change was saved, but this page couldn't update. Reload to see it.");
    });
    if (!undo) await refreshed; // with undo, the change is already on screen
    return ok;
  }

  return {
    skills,
    sessions,
    status,
    error,
    reload: load,
    clearError: () => setError(""),
    saveSkill: (input: SkillInput, id?: string) =>
      write(
        id ? neon.from("skills").update(input).eq("id", id) : neon.from("skills").insert(input),
        "Couldn't save your skill.",
      ),
    deleteSkill: (id: string) => write(neon.from("skills").delete().eq("id", id), "Couldn't delete the skill."),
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
        id
          ? neon.from("sessions").update({ ...input, updated_at: new Date().toISOString() }).eq("id", id)
          : neon.from("sessions").insert(input),
        "Couldn't save your session.",
        () => setSessions(sessions),
      );
    },
    deleteSession: (id: string) => write(neon.from("sessions").delete().eq("id", id), "Couldn't delete the session."),
  };
}
