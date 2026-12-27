"use client";

import { CrashProblem } from "@/components/problem";
import "./globals.css";

/** Replaces the root layout when that is what failed, so it brings its own page. */
export default function GlobalError({ error }: { error: unknown }) {
  return (
    <html lang="en" className="h-full antialiased">
      <head><title>Something went wrong · Skills Learning Tracker</title></head>
      <body className="flex min-h-full flex-col"><CrashProblem error={error} /></body>
    </html>
  );
}
