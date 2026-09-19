"use client";

import { useActionState } from "react";

import { requestMagicLink } from "@/lib/auth/actions";
import type { SignInState } from "@/lib/auth/types";

type SignInFormProperties = Readonly<{ next: string }>;

export function SignInForm({ next }: SignInFormProperties) {
  const [state, action, pending] = useActionState<SignInState, FormData>(requestMagicLink, {
    email: "",
    message: null,
    status: "idle",
  });

  return (
    <form action={action} className="auth-form">
      <input name="next" type="hidden" value={next} />
      <label htmlFor="email">Email address</label>
      <input
        aria-describedby={state.message ? "sign-in-message" : undefined}
        aria-invalid={state.status === "error"}
        autoComplete="email"
        defaultValue={state.email}
        id="email"
        name="email"
        required
        type="email"
      />
      {state.message ? (
        <p
          aria-live="polite"
          id="sign-in-message"
          role={state.status === "error" ? "alert" : undefined}
        >
          {state.message}
        </p>
      ) : null}
      <button disabled={pending} type="submit">
        {pending ? "Sending link…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}
