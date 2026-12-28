"use client";

import { useState } from "react";
import { report } from "./report";

export type Summary = { status: "idle" | "writing" | "failed" | "used-up" | "done"; text: string; ask: () => void };

// Not made on the spot: the demo never sends anything anywhere.
const EXAMPLE =
  "Your Spanish is moving from drills to real use: you held a conversation about travel plans and followed most of a film. Irregular verbs still trip you up. On guitar, the F chord is starting to ring, but the switch from G to C keeps coming up. Next time, spend the first five minutes on that switch alone, slowly, before you play a song.";

/** Kept by the dashboard, so it is still there after a look at another tab or a skill. */
export function useSummary(guest?: boolean): Summary {
  const [state, setState] = useState<Omit<Summary, "ask">>({ status: "idle", text: "" });

  async function ask() {
    if (guest) return setState({ status: "done", text: EXAMPLE });
    setState({ status: "writing", text: "" });
    try {
      const answer = await fetch("/api/summary", { method: "POST" });
      if (answer.status === 429) return setState({ status: "used-up", text: "" });
      if (!answer.ok) throw new Error(`summary answered ${answer.status}`);
      setState({ status: "done", text: (await answer.json()).text });
    } catch (cause) {
      report(cause, "write a summary");
      setState({ status: "failed", text: "" });
    }
  }
  return { ...state, ask };
}
