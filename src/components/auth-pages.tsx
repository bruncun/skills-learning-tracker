"use client";

import { useRouter } from "next/navigation";
import { claimGuestPractice, clearClaim } from "@/lib/guest-store";
import { AuthForm } from "./auth-form";

export function SignIn() {
  const router = useRouter();
  return (
    <AuthForm
      title="Sign in"
      intro="Good to see you again."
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
        const { neon } = await import("@/lib/neon");
        const { error } = await neon.auth.signIn.email({ email, password });
        if (error) return { error: error.message };
        router.replace("/dashboard");
        return {};
      }}
    />
  );
}

export function SignUp() {
  const router = useRouter();
  return (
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
  );
}

export function ForgotPassword() {
  return (
    <AuthForm
      title="Reset your password"
      intro="We'll email you a link to choose a new one."
      submitLabel="Email me a reset link"
      fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]}
      links={[{ href: "/sign-in", label: "Back to sign in" }]}
      onSubmit={async ({ email }) => {
        const { neon } = await import("@/lib/neon");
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

export function ResetPassword() {
  const router = useRouter();
  return (
    <AuthForm
      title="Choose a new password"
      intro="Pick one you don't use anywhere else."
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
