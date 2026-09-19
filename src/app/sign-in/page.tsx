import { getSafeReturnPath } from "@/features/auth/return-path";
import { SignInForm } from "@/features/auth/sign-in-form";
import { SignInScreen } from "@/features/auth/sign-in-screen";

import { requestMagicLink } from "./actions";

type SignInPageProperties = Readonly<{ searchParams: Promise<{ error?: string; next?: string }> }>;

export default async function SignInPage({ searchParams }: SignInPageProperties) {
  const { error, next } = await searchParams;
  const safeNext = getSafeReturnPath(next);

  return (
    <SignInScreen callbackError={error === "callback"}>
      <SignInForm next={safeNext} requestMagicLink={requestMagicLink} />
    </SignInScreen>
  );
}
