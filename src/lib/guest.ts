"use client";

import { useMemo, useSyncExternalStore } from "react";
import { apply, type Change, useChanges } from "./changes";
import type { Tracker } from "./data";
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
  const run = (change: Change) => {
    writeGuest(apply(practice, change));
    if (change.timer) endTimer(change.timer);
  };

  return {
    ...practice,
    status: ready ? "ready" : "loading",
    unsaved: null,
    finishing: [],
    reload: () => {},
    ...useChanges(run),
  };
}
