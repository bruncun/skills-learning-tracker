"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Dashboard } from "@/components/dashboard";
import { Problem } from "@/components/problem";
import { DashboardSkeleton } from "@/components/skeleton";
import { useTracker } from "@/lib/data";
import { releaseHeight } from "@/lib/keep-place";
import { neon } from "@/lib/neon";
import { report } from "@/lib/report";
import { setSignedInHint } from "@/lib/signed-in";
import { loadTheme } from "@/lib/theme";

type AccountProps = { name: string; onSignOut: () => void };

/** Mounted only once there is a session, so nothing is fetched without one. */
function AccountDashboard(props: AccountProps) {
  return <Dashboard {...props} tracker={useTracker()} />;
}

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending, error, refetch } = neon.auth.useSession();

  // The check itself failed, which says nothing about whether you're signed in.
  const unreachable = !session && !isPending && error && error.status !== 401;

  useEffect(() => {
    if (unreachable) report(error, "check session");
  }, [unreachable, error]);

  useEffect(() => {
    if (isPending || unreachable) return;
    setSignedInHint(Boolean(session));
    if (!session) {
      releaseHeight();
      router.replace("/sign-in");
    }
  }, [isPending, unreachable, session, router]);

  const userId = session?.user.id;
  useEffect(() => {
    if (userId) void loadTheme();
  }, [userId]);

  if (unreachable) {
    return (
      <Problem
        title="Couldn't load your practice"
        action={<button type="button" className="btn btn-primary" onClick={() => refetch()}>Try again</button>}
      >
        Everything you&apos;ve logged is safe. Check your connection and try again.
      </Problem>
    );
  }
  if (!session) return <DashboardSkeleton />;

  return (
    <AccountDashboard
      name={session.user.name}
      onSignOut={async () => {
        setSignedInHint(false);
        await neon.auth.signOut();
        router.push("/sign-in");
      }}
    />
  );
}
