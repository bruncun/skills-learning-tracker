"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Dashboard } from "@/components/dashboard";
import { DashboardSkeleton } from "@/components/skeleton";
import { neon } from "@/lib/neon";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = neon.auth.useSession();

  useEffect(() => {
    if (!isPending && !session) router.replace("/sign-in");
  }, [isPending, session, router]);

  if (!session) return <DashboardSkeleton />;

  return (
    <Dashboard
      name={session.user.name}
      onSignOut={async () => {
        await neon.auth.signOut();
        router.push("/sign-in");
      }}
    />
  );
}
