"use client";

import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { VisitorsOnly } from "@/components/visitors-only";

export default function SignUpPage() {
  const router = useRouter();
  return (
    <VisitorsOnly>
      <AuthForm
        title="Create your account"
        intro="Start your practice journal in under a minute."
        submitLabel="Sign up"
        fields={[
          { name: "name", label: "Name", type: "text", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
        ]}
        links={[{ href: "/sign-in", label: "Already have an account? Sign in" }]}
        onSubmit={async ({ name, email, password }) => {
          const { neon } = await import("@/lib/neon");
          const { error } = await neon.auth.signUp.email({ name, email, password });
          if (error) return { error: error.message };
          router.replace("/dashboard");
          return {};
        }}
      />
    </VisitorsOnly>
  );
}
