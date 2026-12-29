import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthPage, EMAIL } from "@/components/auth-page";
import { signUp } from "@/lib/auth-actions";

const title = "Create your account";
export const metadata: Metadata = { title };

export default function SignUpPage() {
  return (
    <AuthPage
      title={title}
      intro="All we need is a name, an email and a password."
      links={[{ href: "/sign-in", label: "Already have an account? Sign in" }]}
    >
      <AuthForm
        submitLabel="Sign up"
        onSubmit={signUp}
        keepsDemo
        fields={[
          { name: "name", label: "Name", type: "text", autoComplete: "name" },
          EMAIL,
          { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
        ]}
      />
      <p className="text-sm text-text-secondary">AI writes your insights from your skills, goals and practice times, never your notes.</p>
    </AuthPage>
  );
}
