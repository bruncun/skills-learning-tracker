"use client";

import { CrashProblem } from "@/components/problem";

export default function ErrorPage({ error }: { error: unknown }) {
  return <CrashProblem error={error} />;
}
