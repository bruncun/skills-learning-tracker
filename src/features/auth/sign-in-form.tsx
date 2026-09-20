"use client";

import { useActionState, useEffect } from "react";

import { initialSignInState, type RequestMagicLink } from "./auth-contract";
import { SignInFormView } from "./sign-in-form-view";

type SignInFormProperties = Readonly<{
  next: string;
  requestMagicLink: RequestMagicLink;
}>;

type ElementLookup = (id: string) => HTMLElement | null;

export function focusInvalidSignInField(
  fieldError: string | null,
  getElementById: ElementLookup = (id) => document.getElementById(id),
) {
  if (fieldError) getElementById("email")?.focus();
}

export function SignInForm({ next, requestMagicLink }: SignInFormProperties) {
  const [state, action, pending] = useActionState(requestMagicLink, initialSignInState);

  useEffect(() => {
    focusInvalidSignInField(state.fieldError);
  }, [state.fieldError]);

  return <SignInFormView action={action} next={next} pending={pending} {...state} />;
}
