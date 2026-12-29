import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SessionEnded, SignedInDashboard } from "@/components/signed-in-dashboard";
import { DashboardSkeleton } from "@/components/skeleton";
import { describePractice } from "@/lib/coach";
import type { Practice } from "@/lib/data";
import { readPractice, readSession } from "@/lib/neon-server";
import { reportOnServer } from "@/lib/report-server";
import { findCoaching } from "@/lib/saved-coaching";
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
  if (practice === "signed-out") return <SessionEnded visitor={visitor} />;
  return <SignedInDashboard practice={practice} coaching={practice && (await readCoaching(practice, visitor.today))} visitor={visitor} />;
}

/** AI's words, if it wrote about this practice before. Otherwise the browser asks for them once the page is there. */
async function readCoaching(practice: Practice, today: string) {
  const described = describePractice(practice, today);
  if (!described) return null;
  return findCoaching(practice.id, described, today).catch((error) => {
    reportOnServer(error, "read a saved summary");
    return null;
  });
}

async function read() {
  const session = await readSession({ extend: false });
  return session ? readPractice(session) : "signed-out";
}
