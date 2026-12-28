import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthPage, EMAIL } from "@/components/auth-page";
import { requestReset } from "@/lib/auth-actions";

const title = "Reset your password";
export const metadata: Metadata = { title };

export default function ForgotPasswordPage() {
  return (
    <AuthPage
      title={title}
      intro="We'll email you a link to choose a new one."
      links={[{ href: "/sign-in", label: "Back to sign in" }]}
    >
      <AuthForm
        submitLabel="Email me a reset link"
        onSubmit={requestReset}
        fields={[EMAIL]}
      />
    </AuthPage>
  );
}
