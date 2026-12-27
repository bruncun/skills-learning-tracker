"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Dashboard } from "@/components/dashboard";
import { neon } from "@/lib/neon";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = neon.auth.useSession();

  useEffect(() => {
    if (!isPending && !session) router.replace("/sign-in");
  }, [isPending, session, router]);

  if (!session) return <main className="p-8 text-text-secondary">Loading…</main>;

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
