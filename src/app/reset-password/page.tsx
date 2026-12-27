"use client";

import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { neon } from "@/lib/neon";

export default function ResetPasswordPage() {
  const router = useRouter();
  return (
    <AuthForm
      title="Choose a new password"
      submitLabel="Save password"
      fields={[{ name: "password", label: "New password (8+ characters)", type: "password", autoComplete: "new-password" }]}
      links={[{ href: "/forgot-password", label: "Request a new link" }]}
      onSubmit={async ({ password }) => {
        const token = new URLSearchParams(window.location.search).get("token");
        if (!token) return { error: "This reset link is missing or expired. Request a new one." };
        const { error } = await neon.auth.resetPassword({ newPassword: password, token });
        if (error) return { error: error.message };
        router.push("/sign-in");
        return {};
      }}
    />
  );
}
