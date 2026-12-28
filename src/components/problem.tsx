"use client";

import { useEffect } from "react";
import { releaseHeight } from "@/lib/before-paint";
import { report } from "@/lib/report";
import { Main } from "./parts";

/** A whole-page message for when there is nothing else to show. */
export function Problem({ title, children, action }: { title: string; children: React.ReactNode; action: React.ReactNode }) {
  // a reload can be holding the old page's height open
  useEffect(releaseHeight, []);
  return (
    <Main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <div role="alert">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 max-w-sm text-text-secondary">{children}</p>
      </div>
      {action}
    </Main>
  );
}

/**
 * Reloads rather than re-rendering: after a release, an open tab can ask for
 * files that are gone, and only a reload gets the new ones.
 */
export function CrashProblem({ error }: { error: unknown }) {
  useEffect(() => report(error, "show the page"), [error]);
  return (
    <Problem
      title="Something went wrong"
      action={<button type="button" className="btn btn-primary" onClick={() => location.reload()}>Reload the page</button>}
    >
      That&apos;s on us, not you. Reloading usually fixes it.
    </Problem>
  );
}
