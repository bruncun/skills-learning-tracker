"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useGuestTracker } from "@/lib/guest";
import { Dashboard } from "./dashboard";
import { DashboardSkeleton, type Shape } from "./skeleton";

// the shape of the untouched sample data, in skill order
const SHAPE: Shape = {
  name: "Guest",
  headline: "You've practiced today. Keep it going.",
  skills: 6,
  sessions: 7,
  todays: 4,
  streaks: [true, true, true, false, true, true],
};
const never = () => () => {};

function Demo() {
  const router = useRouter();
  return <Dashboard name="Guest" guest tracker={useGuestTracker()} onSignOut={() => router.push("/")} />;
}

export function GuestDashboard() {
  // the server doesn't know the visitor's date, so it sends the placeholder
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return (
    <>
      <aside aria-label="Demo" className="border-b border-border-subtle bg-accent-subtle">
        <div className="mx-auto flex w-full max-w-content items-center justify-between gap-4 px-4 py-2 md:px-8">
          <p className="text-sm">
            <strong className="font-semibold">This is a demo with sample data.</strong>{" "}
            <span className="hidden md:inline">Sign up to save your own practice and see it on every device.</span>
            <span className="md:hidden">Sign up to save your own practice.</span>
          </p>
          <Link href="/sign-up" className="btn btn-quiet shrink-0 border-accent/40 px-4 text-sm text-accent">Sign up</Link>
        </div>
      </aside>
      {inBrowser ? <Demo /> : <DashboardSkeleton shape={SHAPE} guest />}
    </>
  );
}
