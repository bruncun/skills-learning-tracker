"use client";

import { useEffect } from "react";
import { releaseHeight } from "@/lib/before-paint";
import { report } from "@/lib/report";
import { Message } from "./parts";

/** For when there is nothing else to show. */
export function Problem(props: { title: string; children: React.ReactNode; action: React.ReactNode }) {
  // a reload can be holding the old page's height open
  useEffect(releaseHeight, []);
  return <Message role="alert" {...props} />;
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
