"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { neon } from "@/lib/neon";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = neon.auth.useSession();

  useEffect(() => {
    if (!isPending && !session) router.replace("/sign-in");
  }, [isPending, session, router]);

  if (!session) return <main className="p-8 text-text-secondary">Loading…</main>;

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-4 p-8">
      <h1 className="text-2xl font-bold">Hello, {session.user.name}</h1>
      <p className="text-text-secondary">Your skills will appear here in the next step.</p>
      <button
        type="button"
        className="min-h-11 self-start rounded-md border border-border px-4"
        onClick={async () => {
          await neon.auth.signOut();
          router.push("/sign-in");
        }}
      >
        Sign out
      </button>
    </main>
  );
}
