import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionEnded, SignedInDashboard } from "@/components/signed-in-dashboard";
import { DashboardSkeleton } from "@/components/skeleton";
import { readPractice, readSession } from "@/lib/neon-server";
import { readVisitor, type Visitor } from "@/lib/visitor";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * The placeholder goes out first and the dashboard follows in the same response. Drawing
 * the placeholder takes this browser's own date and what it showed last time, or things
 * would move when the dashboard replaces it, so it can't be part of the static page.
 */
export default function DashboardPage() {
  return (
    <Suspense>
      <Visit />
    </Suspense>
  );
}

async function Visit() {
  const visitor = await readVisitor();
  return (
    <Suspense fallback={<DashboardSkeleton shape={visitor.shape} today={visitor.today} />}>
      <Practice visitor={visitor} />
    </Suspense>
  );
}

async function Practice({ visitor }: { visitor: Visitor }) {
  const practice = await read().catch((error) => {
    console.error("Couldn't read practice:", error instanceof Error ? error.message : error);
    return null;
  });
  return practice === "signed-out" ? <SessionEnded visitor={visitor} /> : <SignedInDashboard practice={practice} visitor={visitor} />;
}

async function read() {
  const session = await readSession({ extend: false });
  return session ? readPractice(session) : "signed-out";
}
