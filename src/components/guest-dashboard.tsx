"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useGuestTracker } from "@/lib/guest";
import { FIRST_VISIT, type Shape } from "@/lib/shape";
import { neverChanges } from "@/lib/use-media";
import { Dashboard } from "./dashboard";
import { DashboardSkeleton } from "./skeleton";

// the shape of the untouched sample data, in skill order
const SHAPE: Shape = {
  ...FIRST_VISIT,
  name: "Guest",
  headline: "You've already practiced today.",
  skills: 6,
  sessions: 7,
  todays: 4,
  streaks: [true, true, true, false, true, true],
  streak: { current: 8, longest: 8, status: "active" },
};

function Demo() {
  const router = useRouter();
  return <Dashboard name="Guest" guest tracker={useGuestTracker()} onSignOut={() => router.push("/")} />;
}

export function GuestDashboard() {
  // the server doesn't know the visitor's date, so it sends the placeholder
  const inBrowser = useSyncExternalStore(neverChanges, () => true, () => false);
  return (
    <>
      <aside aria-label="Demo" className="border-b border-border-subtle bg-accent-subtle">
        <div className="mx-auto flex w-full max-w-content items-center justify-between gap-4 px-4 py-2 md:px-8">
          <p className="text-sm">
            <strong className="hidden font-semibold md:inline">This data is made up, so change anything you like.</strong>
            <strong className="font-semibold md:hidden">This data is made up.</strong>{" "}
            <span className="hidden md:inline">Sign up to keep your own, on any device.</span>
            <span className="inline-block md:hidden">Sign up to track your own.</span>
          </p>
          <Link href="/sign-up" className="btn shrink-0 border border-accent/40 px-4 text-sm text-accent hover:border-accent hover:bg-accent/15">Sign up</Link>
        </div>
      </aside>
      {inBrowser ? <Demo /> : <DashboardSkeleton shape={SHAPE} guest />}
    </>
  );
}
