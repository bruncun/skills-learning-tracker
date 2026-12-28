import { useCallback, useSyncExternalStore } from "react";
import { toDay } from "./dates";

export function useMedia(query: string, onServer: boolean) {
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => onServer);
}

/** For useSyncExternalStore, when a value only the browser knows is read once and stays put. */
export const neverChanges = () => () => {};

/** The person's own day, and until React runs the one the server worked out for them. */
export const useToday = (onServer: string) => useSyncExternalStore(neverChanges, () => toDay(new Date()), () => onServer);
