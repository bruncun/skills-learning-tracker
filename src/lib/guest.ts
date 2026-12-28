"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Tracker } from "./data";
import { type Edit, putSession, putSkill, removeSession, removeSkill } from "./edits";
import { DATA_KEY, readGuest, writeGuest } from "./guest-store";
import { sampleData } from "./sample";
import { useStored } from "./storage";
import { endTimer } from "./timer";
import { neverChanges, useToday } from "./use-media";
import type { Visitor } from "./visitor";

/**
 * The same interface as useTracker, kept in this tab instead of the database. The server
 * draws the untouched demo. Once it was changed, only the browser can.
 */
export function useGuestTracker(visitor: Pick<Visitor, "today" | "changedDemo">): Tracker {
  const today = useToday(visitor.today);
  const saved = useStored("session", DATA_KEY);
  const practice = useMemo(() => (saved && readGuest(saved)) || sampleData(today), [saved, today]);
  const ready = useSyncExternalStore(neverChanges, () => true, () => !visitor.changedDemo);
  const change = (edit: Edit) => writeGuest(edit(practice));

  return {
    ...practice,
    status: ready ? "ready" : "loading",
    unsaved: null,
    finishing: [],
    reload: () => {},
    saveSkill: (input, id = crypto.randomUUID()) => change(putSkill(input, id)),
    deleteSkill: (id) => change(removeSkill(id)),
    saveSession: (input, id = crypto.randomUUID(), timer) => {
      change(putSession(input, id));
      if (timer) endTimer(timer);
    },
    deleteSession: (id) => change(removeSession(id)),
  };
}
