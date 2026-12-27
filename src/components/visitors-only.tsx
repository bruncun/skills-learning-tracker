"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { neon } from "@/lib/neon";
import { setSignedInHint, signedInHint } from "@/lib/signed-in";
import { DashboardSkeleton } from "./skeleton";

const never = () => () => {};

/** For pages a signed-in person has no use for: they never see them, not even briefly. */
export function VisitorsOnly({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, isPending } = neon.auth.useSession();
  const hint = useSyncExternalStore(never, signedInHint, () => false);

  useEffect(() => {
    if (isPending) return;
    setSignedInHint(Boolean(session));
    if (session) router.replace("/dashboard");
  }, [session, isPending, router]);

  return session || (isPending && hint) ? <DashboardSkeleton /> : children;
}
