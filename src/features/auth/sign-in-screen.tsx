import type { ReactNode } from "react";

import { AuthShell } from "@/components/auth-shell/auth-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { InlineFeedback } from "@/components/ui";

import { signInCopy } from "./auth-contract";

type SignInScreenProperties = Readonly<{
  callbackError?: boolean;
  children: ReactNode;
}>;

export function SignInScreen({ callbackError = false, children }: SignInScreenProperties) {
  return (
    <AuthShell
      brand={<BrandLockup />}
      description="Enter your email to keep building the practice that adds up."
      title="Your progress starts here."
    >
      <div className="grid gap-4">
        {callbackError ? (
          <InlineFeedback severity="error">{signInCopy.callbackFailure}</InlineFeedback>
        ) : null}
        {children}
      </div>
    </AuthShell>
  );
}
