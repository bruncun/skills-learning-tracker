import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";
import { resetPassword } from "@/lib/auth-actions";

const title = "Choose a new password";
export const metadata: Metadata = { title };

export default function ResetPasswordPage() {
  return (
    <AuthPage
      title={title}
      intro="Pick one you don't use anywhere else."
      links={[{ href: "/forgot-password", label: "Request a new link" }]}
    >
      <AuthForm
        submitLabel="Save password"
        onSubmit={resetPassword}
        fields={[{ name: "password", label: "New password", type: "password", autoComplete: "new-password" }]}
      />
    </AuthPage>
  );
}
