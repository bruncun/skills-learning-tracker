"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { report } from "@/lib/report";
import { setSignedInHint, signedInHint } from "@/lib/signed-in";
import { neverChanges } from "@/lib/use-media";

// Visitors never need the dashboard's code or, until they submit a form, the
// database client, so neither is part of these pages' first download.
const DashboardSkeleton = dynamic(() => import("./skeleton").then((m) => m.DashboardSkeleton));


/** For pages a signed-in person has no use for: they never see them, not even briefly. */
export function VisitorsOnly({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const landing = usePathname() === "/";
  const hint = useSyncExternalStore(neverChanges, signedInHint, () => false);
  const [signedIn, setSignedIn] = useState<boolean>(); // undefined until checked

  useEffect(() => {
    // Most people on the landing page are new, and checking costs them a third of the
    // page's code. Anyone missed here is still sent on by the sign-in page.
    if (landing && !signedInHint()) return;
    let current = true;
    async function check() {
      const { neon } = await import("@/lib/neon");
      const { data } = await neon.auth.getSession();
      if (!current) return;
      setSignedInHint(Boolean(data));
      setSignedIn(Boolean(data));
      if (data) router.replace("/dashboard");
    }
    check().catch((cause) => {
      report(cause, "check session");
      if (current) setSignedIn(false);
    });
    return () => {
      current = false;
    };
  }, [router, landing]);

  return signedIn ?? hint ? <DashboardSkeleton /> : children;
}
