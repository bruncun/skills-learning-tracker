"use client";

import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/auth-form";

export default function ResetPasswordPage() {
  const router = useRouter();
  return (
    <AuthForm
      title="Choose a new password"
      intro="Pick something you have not used elsewhere."
      submitLabel="Save password"
      fields={[{ name: "password", label: "New password", type: "password", autoComplete: "new-password" }]}
      links={[{ href: "/forgot-password", label: "Request a new link" }]}
      onSubmit={async ({ password }) => {
        const token = new URLSearchParams(window.location.search).get("token");
        if (!token) return { error: "This reset link is missing or expired. Request a new one." };
        const { neon } = await import("@/lib/neon");
        const { error } = await neon.auth.resetPassword({ newPassword: password, token });
        if (error) return { error: error.message };
        router.push("/sign-in");
        return {};
      }}
    />
  );
}
