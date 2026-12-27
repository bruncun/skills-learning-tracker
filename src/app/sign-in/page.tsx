"use client";

import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { VisitorsOnly } from "@/components/visitors-only";
import { neon } from "@/lib/neon";

export default function SignInPage() {
  const router = useRouter();
  return (
    <VisitorsOnly>
      <AuthForm
        title="Sign in"
        intro="Welcome back. Your streak is waiting."
        submitLabel="Sign in"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
        links={[
          { href: "/forgot-password", label: "Forgot your password?" },
          { href: "/sign-up", label: "Create an account" },
        ]}
        onSubmit={async ({ email, password }) => {
          const { error } = await neon.auth.signIn.email({ email, password });
          if (error) return { error: error.message };
          router.replace("/dashboard");
          return {};
        }}
      />
    </VisitorsOnly>
  );
}
