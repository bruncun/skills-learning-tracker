import type { Metadata } from "next";
import { connection } from "next/server";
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
export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense>
      <Visit searchParams={searchParams} />
    </Suspense>
  );
}

async function Visit({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const visitor = await readVisitor();
  return (
    <Suspense fallback={<DashboardSkeleton visitor={visitor} skillPage={Boolean((await searchParams).skill)} />}>
      <Practice visitor={visitor} />
    </Suspense>
  );
}

async function Practice({ visitor }: { visitor: Visitor }) {
  await connection(); // only for a real visit: a page fetched ahead stops at the placeholder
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
