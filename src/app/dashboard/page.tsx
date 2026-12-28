import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { Suspense } from "react";
import { SessionEnded, SignedInDashboard } from "@/components/signed-in-dashboard";
import { DashboardSkeleton } from "@/components/skeleton";
import { toDay } from "@/lib/dates";
import { readPractice, readSession } from "@/lib/neon-server";
import { readVisitor } from "@/lib/visitor";

export const metadata: Metadata = { title: "Dashboard" };

/** The placeholder is static and shows at once; the dashboard follows in the same response. */
export default function DashboardPage() {
  return (
    <Suspense fallback={<Placeholder />}>
      <Practice />
    </Suspense>
  );
}

/** Drawn again every hour, so its calendar is about right. */
async function Placeholder() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 31_536_000 });
  return <DashboardSkeleton builtOn={toDay(new Date())} />;
}

async function Practice() {
  await connection(); // only for a real visit, never ahead of time
  const visitor = await readVisitor();
  const practice = await read().catch((error) => {
    console.error("Couldn't read practice:", error instanceof Error ? error.message : error);
    return null;
  });
  return practice === "signed-out" ? <SessionEnded /> : <SignedInDashboard practice={practice} visitor={visitor} />;
}

async function read() {
  const session = await readSession({ extend: false });
  return session ? readPractice(session) : "signed-out";
}
