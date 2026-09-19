"use client";

import { useActionState } from "react";

import { requestMagicLink } from "@/lib/auth/actions";
import type { SignInState } from "@/lib/auth/types";

import { SignInFormView } from "./sign-in-form-view";

type SignInFormProperties = Readonly<{ next: string }>;

export function SignInForm({ next }: SignInFormProperties) {
  const [state, action, pending] = useActionState<SignInState, FormData>(requestMagicLink, {
    email: "",
    fieldError: null,
    message: null,
    status: "idle",
  });

  return <SignInFormView action={action} next={next} pending={pending} {...state} />;
}
