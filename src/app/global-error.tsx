"use client";

import { useEffect } from "react";
import { CrashProblem } from "@/components/problem";
import { report } from "@/lib/report";
import "./globals.css";

/** Replaces the root layout when that is what failed, so it brings its own page. */
export default function GlobalError({ error }: { error: unknown }) {
  useEffect(() => report(error, "show the page"), [error]);
  return (
    <html lang="en" className="h-full antialiased">
      <head><title>Something went wrong · Skills Learning Tracker</title></head>
      <body className="flex min-h-full flex-col"><CrashProblem /></body>
    </html>
  );
}
