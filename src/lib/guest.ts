"use client";

import { useState } from "react";
import type { Tracker } from "./data";
import { toDay } from "./dates";
import { type Practice, readGuest, writeGuest } from "./guest-store";
import { sampleData } from "./sample";
import { newestFirst } from "./stats";

/** The same interface as useTracker, kept in this tab instead of the database. */
export function useGuestTracker(): Tracker {
  const [practice, setPractice] = useState<Practice>(() => readGuest() ?? sampleData(toDay(new Date())));

  async function update(change: (current: Practice) => Practice) {
    const next = change(practice);
    setPractice(next);
    writeGuest(next);
    return true;
  }

  return {
    ...practice,
    status: "ready",
    error: "",
    reload: () => {},
    clearError: () => {},
    saveSkill: (input, id) =>
      update(({ skills, sessions }) => ({
        sessions,
        skills: id
          ? skills.map((s) => (s.id === id ? { ...s, ...input } : s))
          : [...skills, { ...input, id: crypto.randomUUID(), created_at: new Date().toISOString() }],
      })),
    deleteSkill: (id) =>
      update(({ skills, sessions }) => ({
        skills: skills.filter((s) => s.id !== id),
        sessions: sessions.filter((s) => s.skill_id !== id),
      })),
    saveSession: (input, id) =>
      update(({ skills, sessions }) => ({
        skills,
        sessions: (id
          ? sessions.map((s) => (s.id === id ? { ...s, ...input } : s))
          : [{ ...input, id: crypto.randomUUID(), created_at: new Date().toISOString() }, ...sessions]
        ).sort(newestFirst),
      })),
    deleteSession: (id) =>
      update(({ skills, sessions }) => ({ skills, sessions: sessions.filter((s) => s.id !== id) })),
  };
}
