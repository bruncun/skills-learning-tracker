"use client";

import { useEffect, useRef } from "react";
import { changeInWords, type Snapshot } from "@/lib/announce";

/** Says out loud what changed. `aria-live` is spelled out because an open dialog hides everything without it. */
export function Announcer({ timer, skills, sessions, streak }: Snapshot) {
  const region = useRef<HTMLParagraphElement>(null);
  const last = useRef<Snapshot>(null);
  useEffect(() => {
    const now = { timer, skills, sessions, streak };
    const words = last.current && changeInWords(last.current, now);
    last.current = now;
    if (words && region.current) region.current.textContent = words;
  }, [timer, skills, sessions, streak]);
  return <p ref={region} role="status" aria-live="polite" data-announcer className="sr-only" />;
}
