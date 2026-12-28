"use client";

import { useEffect } from "react";
import { signOut } from "@/lib/auth-actions";
import { forgetUnsaved } from "@/lib/changes";
import type { Coaching } from "@/lib/coach";
import { type Practice, useTracker } from "@/lib/data";
import { forgetShape } from "@/lib/shape";
import { useOpenSkill } from "@/lib/skill-url";
import { forgetCoach } from "@/lib/use-coach";
import type { Visitor } from "@/lib/visitor";
import { Dashboard } from "./dashboard";
import { DashboardSkeleton } from "./skeleton";

/** Leaves with a full page load, so nothing of this person stays in the browser for the next one. */
async function leave({ onPurpose = false } = {}) {
  await signOut();
  forgetShape();
  forgetCoach();
  if (onPurpose) forgetUnsaved(); // otherwise they are saved after signing in again
  window.location.replace("/sign-in");
}

/** For a session that has ended: its cookie has to go, or the sign-in page would lead back here. */
export function SessionEnded({ visitor }: { visitor: Visitor }) {
  useEffect(() => void leave(), []);
  return <DashboardSkeleton visitor={visitor} skillPage={useOpenSkill()[0] !== null} />;
}

export function SignedInDashboard({ practice, coaching, visitor }: { practice: Practice | null; coaching: Coaching | null; visitor: Visitor }) {
  const tracker = useTracker(practice);
  if (tracker.status === "signed-out") return <SessionEnded visitor={visitor} />;
  return <Dashboard name={tracker.name} tracker={tracker} coaching={coaching} visitor={visitor} onSignOut={() => void leave({ onPurpose: true })} />;
}
