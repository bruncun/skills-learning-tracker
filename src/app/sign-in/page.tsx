import { SignInForm } from "@/components/sign-in-form/sign-in-form";
import { SignInScreen } from "@/components/sign-in-form/sign-in-screen";
import { getSafeReturnPath } from "@/lib/auth/return-path";

type SignInPageProperties = Readonly<{ searchParams: Promise<{ error?: string; next?: string }> }>;

export default async function SignInPage({ searchParams }: SignInPageProperties) {
  const { error, next } = await searchParams;
  const safeNext = getSafeReturnPath(next);

  return (
    <SignInScreen callbackError={error === "callback"}>
      <SignInForm next={safeNext} />
    </SignInScreen>
  );
}
