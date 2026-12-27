"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthForm } from "@/components/auth-form";
import { neon } from "@/lib/neon";

export default function SignUpPage() {
  const router = useRouter();
  const { data: session } = neon.auth.useSession();

  useEffect(() => {
    if (session) router.replace("/dashboard");
  }, [session, router]);

  return (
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
        const { error } = await neon.auth.signUp.email({ name, email, password });
        if (error) return { error: error.message };
        router.replace("/dashboard");
        return {};
      }}
    />
  );
}
