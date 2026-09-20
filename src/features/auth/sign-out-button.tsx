"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui";

type SignOutButtonProperties = Readonly<{
  compact?: boolean;
}>;

export function SignOutButton({ compact = false }: SignOutButtonProperties) {
  const { pending } = useFormStatus();

  return (
    <Button
      aria-live="polite"
      disabled={pending}
      size={compact ? "compact" : undefined}
      type="submit"
      variant="secondary"
    >
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}
