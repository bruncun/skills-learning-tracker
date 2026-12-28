import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthPage, EMAIL } from "@/components/auth-page";
import { signIn } from "@/lib/auth-actions";

const title = "Sign in";
export const metadata: Metadata = { title };

export default function SignInPage() {
  return (
    <AuthPage
      title={title}
      intro="Good to see you again."
      links={[
        { href: "/forgot-password", label: "Forgot your password?" },
        { href: "/sign-up", label: "Create an account" },
      ]}
    >
      <AuthForm
        submitLabel="Sign in"
        onSubmit={signIn}
        fields={[EMAIL, { name: "password", label: "Password", type: "password", autoComplete: "current-password" }]}
      />
    </AuthPage>
  );
}
