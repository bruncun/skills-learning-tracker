"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui";

type SignOutButtonProperties = Readonly<{
  compact?: boolean;
  pending?: boolean;
}>;

export function SignOutButton({ compact = false, pending }: SignOutButtonProperties) {
  const { pending: formPending } = useFormStatus();
  const isPending = pending ?? formPending;

  return (
    <Button
      aria-live="polite"
      className={compact ? "max-[359px]:w-11 max-[359px]:!px-0" : undefined}
      disabled={isPending}
      size={compact ? "compact" : undefined}
      type="submit"
      variant="secondary"
    >
      {compact ? <LogOut aria-hidden="true" className="size-4 min-[360px]:hidden" /> : null}
      <span className={compact ? "max-[359px]:sr-only" : undefined}>
        {isPending ? "Signing out…" : "Sign out"}
      </span>
    </Button>
  );
}
