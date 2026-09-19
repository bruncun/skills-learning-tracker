import { AuthShell } from "@/components/auth-shell/auth-shell";
import { SignInForm } from "@/components/sign-in-form/sign-in-form";
import { getSafeReturnPath } from "@/lib/auth/return-path";

type SignInPageProperties = Readonly<{ searchParams: Promise<{ error?: string; next?: string }> }>;

export default async function SignInPage({ searchParams }: SignInPageProperties) {
  const { error, next } = await searchParams;
  const safeNext = getSafeReturnPath(next);

  return (
    <AuthShell>
      <h1 id="auth-title">Sign in to continue</h1>
      <p>Enter your email. We will send one secure sign-in link.</p>
      {error === "callback" ? (
        <p role="alert">The sign-in link is invalid or expired. Request a new link.</p>
      ) : null}
      <SignInForm next={safeNext} />
    </AuthShell>
  );
}
