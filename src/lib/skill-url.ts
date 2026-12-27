"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

// A skill's page is /dashboard?skill=<id>. It is a real address (back, reload and
// bookmarks work), but opening it needs no request: the practice is already loaded.
export const skillUrl = (id: string) => `?skill=${encodeURIComponent(id)}`;

/** For a real link that switches without loading anything. Opening it in a new tab still works. */
export const onPlainClick = (go: () => void) => (event: React.MouseEvent) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  go();
};

/** The skill in the address, and a way to change it. Going back returns to where you were on the dashboard. */
export function useOpenSkill() {
  const id = useSearchParams().get("skill");
  const dashboardPlace = useRef(0);

  useEffect(() => {
    if (id) document.documentElement.dataset.view = "skill";
    return () => {
      delete document.documentElement.dataset.view;
    };
  }, [id]);

  const previous = useRef(id);
  useLayoutEffect(() => {
    if (previous.current === id) return;
    previous.current = id;
    window.scrollTo({ top: id ? 0 : dashboardPlace.current, behavior: "instant" });
  }, [id]);

  const open = useCallback((next: string | null) => {
    if (next) dashboardPlace.current = window.scrollY;
    window.history.pushState(null, "", next ? skillUrl(next) : window.location.pathname);
  }, []);

  return [id, open] as const;
}
