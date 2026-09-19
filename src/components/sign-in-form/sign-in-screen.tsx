import type { ReactNode } from "react";

import { AuthShell } from "../auth-shell/auth-shell";
import { BrandLockup } from "../brand-lockup/brand-lockup";
import { InlineFeedback } from "../ui/inline-feedback";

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
          <InlineFeedback severity="error">
            That sign-in link has expired. Request a fresh one to continue.
          </InlineFeedback>
        ) : null}
        {children}
      </div>
    </AuthShell>
  );
}
