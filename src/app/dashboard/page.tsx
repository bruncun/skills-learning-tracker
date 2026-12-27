"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Dashboard } from "@/components/dashboard";
import { DashboardSkeleton } from "@/components/skeleton";
import { useTracker } from "@/lib/data";
import { releaseHeight } from "@/lib/before-paint";
import { setSignedInHint } from "@/lib/signed-in";

export default function DashboardPage() {
  const router = useRouter();
  const tracker = useTracker();
  const { status } = tracker;

  useEffect(() => {
    if (status === "ready") setSignedInHint(true);
    if (status === "signed-out") {
      setSignedInHint(false);
      releaseHeight();
      router.replace("/sign-in");
    }
  }, [status, router]);

  if (status === "loading" || status === "signed-out") return <DashboardSkeleton />;

  return (
    <Dashboard
      name={tracker.name}
      tracker={tracker}
      onSignOut={async () => {
        setSignedInHint(false);
        const { neon } = await import("@/lib/neon");
        await neon.auth.signOut();
        router.push("/sign-in");
      }}
    />
  );
}
