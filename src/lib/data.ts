"use client";

import { useCallback, useEffect, useState } from "react";
import { neon } from "./neon";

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

const newestFirst = (a: Session, b: Session) =>
  b.practiced_on.localeCompare(a.practiced_on) || b.created_at.localeCompare(a.created_at);

export function useTracker() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [skillResult, sessionRows] = await Promise.all([
        neon.from("skills").select("id, name, color, goal_type, goal_hours, created_at").order("created_at"),
        fetchSessions(),
      ]);
      if (skillResult.error) throw skillResult.error;
      setSkills(skillResult.data as Skill[]);
      setSessions(sessionRows);
      setStatus("ready");
    } catch {
      setStatus("failed");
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
  async function write(request: PromiseLike<{ error: unknown }>, failure: string) {
    setError("");
    let ok = false;
    try {
      ok = !(await request).error;
    } catch {
      ok = false;
    }
    if (!ok) setError(`${failure} Check your connection and try again.`);
    await load();
    return ok;
  }

  return {
    skills,
    sessions,
    status,
    error,
    reload: load,
    saveSkill: (input: SkillInput, id?: string) =>
      write(
        id ? neon.from("skills").update(input).eq("id", id) : neon.from("skills").insert(input),
        "Couldn't save your skill.",
      ),
    deleteSkill: (id: string) => write(neon.from("skills").delete().eq("id", id), "Couldn't delete the skill."),
    saveSession: (input: SessionInput, id?: string) => {
      // Optimistic: show it now; the reload after the write confirms or rolls back.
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
      );
    },
    deleteSession: (id: string) => write(neon.from("sessions").delete().eq("id", id), "Couldn't delete the session."),
  };
}
