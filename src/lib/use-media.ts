import { useCallback, useSyncExternalStore } from "react";

export function useMedia(query: string) {
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** For useSyncExternalStore, when a value only the browser knows is read once and stays put. */
export const neverChanges = () => () => {};
