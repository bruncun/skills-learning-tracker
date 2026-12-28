"use client";

import { useRouter } from "next/navigation";
import { useGuestTracker } from "@/lib/guest";
import { FIRST_VISIT, type Shape } from "@/lib/shape";
import type { Visitor } from "@/lib/visitor";
import { Dashboard } from "./dashboard";

// the placeholder, for a demo that was changed: the shape of the untouched sample data, in skill order
const SHAPE: Shape = {
  ...FIRST_VISIT,
  name: "Guest",
  headline: "You've already practiced today.",
  skills: 6,
  sessions: 13,
  todays: 4,
  streaks: [true, true, true, false, true, true],
  streak: { current: 8, longest: 8, status: "active" },
  coach: { week: true, pattern: true, nudge: true },
};

export function GuestDashboard({ visitor }: { visitor: Visitor }) {
  const router = useRouter();
  return <Dashboard name="Guest" guest tracker={useGuestTracker(visitor)} visitor={{ ...visitor, shape: SHAPE }} onSignOut={() => router.push("/")} />;
}
