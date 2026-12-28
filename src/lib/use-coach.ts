"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Coaching, coachingFor, describePractice } from "./coach";
import type { Data } from "./data";
import { report } from "./report";
import { readStored, store, useStored } from "./storage";

type Written = Coaching & { /** What it was about. */ practice: string };
/** "app": the app's own words, when AI can't write or the practice has changed since it did. */
export type Coach = Coaching & { status: "writing" | "app" | "ai"; /** AI's words came after the page did. */ late?: boolean };

const KEY = "skilltrack-coaching"; // what AI wrote and what it was about, for as long as the tab is open
const read = (text: string | null): Written | null => JSON.parse(text ?? "null");

/** For signing out. */
export const forgetCoach = () => store("session", KEY, null);

/** What the coach says. AI writes it when the dashboard opens, unless `first` came with the page. The demo sends nothing, so it keeps the app's words. */
export function useCoach({ skills, sessions }: Data, today: string, { ready, guest, first }: { ready: boolean; guest?: boolean; first: Coaching | null }): Coach {
  const { practice, own } = useMemo(
    () => ({ practice: describePractice({ skills, sessions }, today), own: coachingFor({ skills, sessions }, today) }),
    [skills, sessions, today],
  );
  const [sent] = useState<Written | null>(first && practice ? { ...first, practice } : null);
  const [writing, setWriting] = useState(!guest && practice !== null && !sent);
  const stored = useStored("session", KEY);
  const kept = useMemo(() => (guest ? null : read(stored)), [guest, stored]);
  const written = [sent, kept].find((one) => one?.practice === practice) ?? kept ?? sent;

  const write = useCallback(async () => {
    try {
      const answer = await fetch("/api/summary", { method: "POST" });
      if (answer.ok) store("session", KEY, JSON.stringify({ ...(await answer.json()), practice }));
      else if (answer.status !== 429) throw new Error(`summary answered ${answer.status}`); // 429: a limit was reached
    } catch (cause) {
      report(cause, "write a summary");
    }
    setWriting(false);
  }, [practice]);

  const opened = useRef(false);
  useEffect(() => {
    if (guest || !ready || opened.current) return;
    opened.current = true;
    // straight from storage: on the first render after a reload `written` is still empty
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the server can't see storage either
    if (!practice || sent?.practice === practice || read(readStored("session", KEY))?.practice === practice) setWriting(false);
    else void write();
  }, [guest, ready, practice, sent, write]);

  // these don't go out of date
  const later = { questions: { ...own.questions, ...written?.questions }, milestones: written?.milestones ?? {} };
  if (written?.practice !== practice || !written) return { ...own, ...later, status: writing ? "writing" : "app" };
  // only what the facts have, so AI can't add a streak or a habit that isn't there
  const patterns = Object.fromEntries(Object.entries(own.patterns).map(([id, pattern]) => [id, written.patterns[id] ?? pattern]));
  return { week: written.week, patterns, nudge: own.nudge && (written.nudge || own.nudge), ...later, status: "ai", late: written !== sent };
}
