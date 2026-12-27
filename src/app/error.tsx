"use client";

import { useEffect } from "react";
import { CrashProblem } from "@/components/problem";
import { report } from "@/lib/report";

export default function ErrorPage({ error }: { error: unknown }) {
  useEffect(() => report(error, "show the page"), [error]);
  return <CrashProblem />;
}
