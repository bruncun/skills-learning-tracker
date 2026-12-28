"use client";

import { useEffect } from "react";
import { signOut } from "@/lib/auth-actions";
import { type Practice, useTracker } from "@/lib/data";
import type { Visitor } from "@/lib/visitor";
import { Dashboard } from "./dashboard";
import { DashboardSkeleton } from "./skeleton";

/** Leaves with a full page load, so nothing of this person stays in the browser for the next one. */
async function leave() {
  await signOut();
  window.location.replace("/sign-in");
}

/** For a session that has ended: its cookie has to go, or the sign-in page would lead back here. */
export function SessionEnded() {
  useEffect(() => void leave(), []);
  return <DashboardSkeleton />;
}

export function SignedInDashboard({ practice, visitor }: { practice: Practice | null; visitor: Visitor }) {
  const tracker = useTracker(practice);
  if (tracker.status === "signed-out") return <SessionEnded />;
  return <Dashboard name={tracker.name} tracker={tracker} visitor={visitor} onSignOut={leave} />;
}
