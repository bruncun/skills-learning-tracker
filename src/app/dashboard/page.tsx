"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Dashboard } from "@/components/dashboard";
import { DashboardSkeleton } from "@/components/skeleton";
import { useTracker } from "@/lib/data";
import { releaseHeight } from "@/lib/keep-place";
import { neon } from "@/lib/neon";
import { setSignedInHint } from "@/lib/signed-in";
import { loadTheme } from "@/lib/theme";

type AccountProps = { name: string; onSignOut: () => void };

/** Mounted only once there is a session, so nothing is fetched without one. */
function AccountDashboard(props: AccountProps) {
  return <Dashboard {...props} tracker={useTracker()} />;
}

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = neon.auth.useSession();

  useEffect(() => {
    if (isPending) return;
    setSignedInHint(Boolean(session));
    if (!session) {
      releaseHeight();
      router.replace("/sign-in");
    }
  }, [isPending, session, router]);

  const userId = session?.user.id;
  useEffect(() => {
    if (userId) void loadTheme();
  }, [userId]);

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
