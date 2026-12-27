"use client";

import { useState } from "react";
import type { Tracker } from "./data";
import { toDay } from "./dates";
import { type Edit, putSession, putSkill, removeSession, removeSkill } from "./edits";
import { type Practice, readGuest, writeGuest } from "./guest-store";
import { sampleData } from "./sample";

/** The same interface as useTracker, kept in this tab instead of the database. */
export function useGuestTracker(): Tracker {
  const [practice, setPractice] = useState<Practice>(() => readGuest() ?? sampleData(toDay(new Date())));

  function change(edit: Edit) {
    const next = edit(practice);
    setPractice(next);
    writeGuest(next);
  }

  return {
    ...practice,
    status: "ready",
    unsaved: null,
    reload: () => {},
    saveSkill: (input, id = crypto.randomUUID()) => change(putSkill(input, id)),
    deleteSkill: (id) => change(removeSkill(id)),
    saveSession: async (input, id = crypto.randomUUID()) => change(putSession(input, id)),
    deleteSession: (id) => change(removeSession(id)),
  };
}
