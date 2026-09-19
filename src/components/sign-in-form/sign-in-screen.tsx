import type { ReactNode } from "react";

import { AuthShell } from "../auth-shell/auth-shell";
import { InlineFeedback } from "../ui/inline-feedback";

type SignInScreenProperties = Readonly<{
  callbackError?: boolean;
  children: ReactNode;
}>;

export function SignInScreen({ callbackError = false, children }: SignInScreenProperties) {
  return (
    <AuthShell
      brand="Skills"
      description="Enter your email and we’ll send you a sign-in link."
      title="Welcome to Skills"
    >
      <div className="grid gap-4">
        {callbackError ? (
          <InlineFeedback severity="error">
            That link is invalid or has expired. Request a new one.
          </InlineFeedback>
        ) : null}
        {children}
      </div>
    </AuthShell>
  );
}
