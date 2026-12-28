"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Coaching, describePractice, patternInWords, questionAbout, weekInWords } from "./coach";
import { COACH_COOKIE, setCookie, YEAR } from "./cookies";
import type { Data, Skill } from "./data";
import { report } from "./report";
import { readStored, store, useStored } from "./storage";

export type Coach = Pick<Coaching, "week" | "pattern"> & {
  /**
   * Whose words these are. "done": AI's. All others are the app's own: AI is "off", still
   * "writing", "failed", "used-up", or wrote before the practice "changed".
   */
  status: "off" | "writing" | "failed" | "used-up" | "changed" | "done";
  /** Turns AI on, and has it write. */
  ask: () => void;
  turnOff: () => void;
};

const KEY = "skilltrack-coaching"; // what AI wrote and what it was about, for as long as the tab is open

const read = (text: string | null): (Coaching & { practice: string }) | null => JSON.parse(text ?? "null");

/** For signing out: the next person here decides for themselves. */
export function forgetCoach() {
  setCookie(COACH_COOKIE, "", 0);
  store("session", KEY, null);
}

// Not made on the spot: the demo never sends anything anywhere.
const EXAMPLE = {
  about: "G-C switch", // in the sample notes; once that session is gone, so is the example
  notes: "Your Spanish is moving from drills to real conversation, and the F chord is starting to ring on guitar.",
  suggestion: "Spend the first five minutes of guitar on the switch from G to C, slowly, before you play a song.",
};

/**
 * What the coach says. AI writes only for people who turned it on, because their notes go to an AI
 * service: when they open the dashboard, and after that when they ask. `on` comes from a cookie, so the server knows too.
 */
export function useCoach(data: Data, today: string, { on: wasOn, ready, guest }: { on: boolean; ready: boolean; guest?: boolean }): Coach & { questionFor: (skill: Skill) => string } {
  const { skills, sessions } = data;
  const [on, setOn] = useState(wasOn && !guest);
  const [request, setRequest] = useState<"idle" | "writing" | "failed" | "used-up">(on ? "writing" : "idle");
  const stored = useStored("session", KEY);
  const written = useMemo(() => (on ? read(stored) : null), [on, stored]);
  const { practice, week, pattern } = useMemo(
    () => ({ practice: describePractice({ skills, sessions }, today), week: weekInWords({ skills, sessions }, today), pattern: patternInWords({ skills, sessions }, today) }),
    [skills, sessions, today],
  );
  const current = written !== null && written.practice === practice;

  if (current && request !== "idle") setRequest("idle");

  const write = useCallback(async () => {
    try {
      const answer = await fetch("/api/summary", { method: "POST" });
      if (answer.status === 429) return setRequest("used-up");
      if (!answer.ok) throw new Error(`summary answered ${answer.status}`);
      store("session", KEY, JSON.stringify({ ...(await answer.json()), practice }));
    } catch (cause) {
      report(cause, "write a summary");
      setRequest("failed");
    }
  }, [practice]);

  const opened = useRef(false);
  useEffect(() => {
    if (!ready || !practice || opened.current) return;
    opened.current = true;
    // straight from storage: on the first render after a reload `written` is still empty
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only once the answer is in
    if (on && read(readStored("session", KEY))?.practice !== practice) void write();
  }, [ready, practice, on, write]);

  const actions = {
    ask: () => {
      setCookie(COACH_COOKIE, "on", YEAR);
      setOn(true);
      setRequest("writing");
      void write();
    },
    turnOff: () => {
      forgetCoach();
      setOn(false);
      setRequest("idle");
    },
    questionFor: (skill: Skill) => written?.questions[skill.id] ?? questionAbout(skill, today),
  };

  if (guest && sessions.some((s) => s.notes?.includes(EXAMPLE.about))) {
    return { week: `${week} ${EXAMPLE.notes}`, pattern: `${pattern} ${EXAMPLE.suggestion}`, status: "done", ...actions };
  }
  if (current) return { week: written.week, pattern: written.pattern, status: "done", ...actions };
  return { week, pattern, status: !on || !practice ? "off" : request === "idle" ? "changed" : request, ...actions };
}
