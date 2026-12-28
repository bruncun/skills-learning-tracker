import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SessionEnded, SignedInDashboard } from "@/components/signed-in-dashboard";
import { DashboardSkeleton } from "@/components/skeleton";
import { readPractice, readSession } from "@/lib/neon-server";
import { reportOnServer } from "@/lib/report-server";
import { readVisitor, type Visitor } from "@/lib/visitor";

export const metadata: Metadata = { title: "Dashboard" };

// Lets the page wait for the practice instead of sending an empty one first: whatever is on
// screen first, React keeps there for about 300 ms, and the practice is usually here before that.
export const instant = false;
const PATIENCE = 300;

/** Complete when the database is quick. When it isn't, a placeholder goes first and the rest follows. */
export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  await connection(); // only for a real visit, never ahead of time
  const [visitor, { skill }] = await Promise.all([readVisitor(), searchParams]);
  const dashboard = drawDashboard(visitor);
  const inTime = await Promise.race([dashboard, new Promise<null>((done) => setTimeout(done, PATIENCE, null))]);
  return inTime ?? <Suspense fallback={<DashboardSkeleton visitor={visitor} skillPage={Boolean(skill)} />}>{dashboard}</Suspense>;
}

async function drawDashboard(visitor: Visitor) {
  const practice = await read().catch((error) => {
    reportOnServer(error, "read practice");
    return null;
  });
  return practice === "signed-out" ? <SessionEnded visitor={visitor} /> : <SignedInDashboard practice={practice} visitor={visitor} />;
}

async function read() {
  const session = await readSession({ extend: false });
  return session ? readPractice(session) : "signed-out";
}
