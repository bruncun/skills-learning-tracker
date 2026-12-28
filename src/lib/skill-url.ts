"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useLayoutEffect, useRef } from "react";
import { focusHeading } from "./focus";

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

  const previous = useRef(id);
  useLayoutEffect(() => {
    if (previous.current === id) return;
    const from = previous.current;
    previous.current = id;
    window.scrollTo({ top: id ? 0 : dashboardPlace.current, behavior: "instant" });
    // what was clicked is gone, so go to the new heading, or back to the skill that was open
    const card = !id && from && document.querySelector<HTMLElement>(`main a[href="${CSS.escape(skillUrl(from))}"]`);
    if (card) card.focus({ preventScroll: true });
    else focusHeading();
  }, [id]);

  const open = useCallback((next: string | null) => {
    if (next && !previous.current) dashboardPlace.current = window.scrollY; // not a place on another skill's page
    window.history.pushState(null, "", next ? skillUrl(next) : window.location.pathname);
  }, []);

  return [id, open] as const;
}
