"use client";

import { AuthForm } from "@/components/auth-form";
import { neon } from "@/lib/neon";

export default function ForgotPasswordPage() {
  return (
    <AuthForm
      title="Reset your password"
      intro="We'll email you a link to choose a new one."
      submitLabel="Email me a reset link"
      fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]}
      links={[{ href: "/sign-in", label: "Back to sign in" }]}
      onSubmit={async ({ email }) => {
        const { error } = await neon.auth.requestPasswordReset({
          email,
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) return { error: error.message };
        return { message: "If that address has an account, a reset link is on its way." };
      }}
    />
  );
}
