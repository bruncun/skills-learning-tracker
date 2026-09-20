"use client";

import { useFormStatus } from "react-dom";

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
      disabled={isPending}
      size={compact ? "compact" : undefined}
      type="submit"
      variant="secondary"
    >
      {isPending ? "Signing out…" : "Sign out"}
    </Button>
  );
}
