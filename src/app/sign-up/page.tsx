"use client";

import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { VisitorsOnly } from "@/components/visitors-only";
import { claimGuestPractice, clearClaim } from "@/lib/guest-store";

export default function SignUpPage() {
  const router = useRouter();
  return (
    <VisitorsOnly>
      <AuthForm
        title="Create your account"
        intro="All we need is a name, an email and a password."
        submitLabel="Sign up"
        fields={[
          { name: "name", label: "Name", type: "text", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
        ]}
        links={[{ href: "/sign-in", label: "Already have an account? Sign in" }]}
        onSubmit={async ({ name, email, password }) => {
          // before the request: the dashboard can open as soon as the session exists
          claimGuestPractice();
          try {
            const { neon } = await import("@/lib/neon");
            const { error } = await neon.auth.signUp.email({ name, email, password });
            if (error) throw error;
          } catch (error) {
            clearClaim();
            throw error;
          }
          router.replace("/dashboard");
          return {};
        }}
      />
    </VisitorsOnly>
  );
}
