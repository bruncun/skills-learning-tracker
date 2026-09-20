"use client";

import { useActionState } from "react";

import { useFocusInvalidControl } from "@/hooks/use-focus-invalid-control";
import { initialSignInState, type RequestMagicLink } from "./auth-contract";
import { SignInFormView } from "./sign-in-form-view";

type SignInFormProperties = Readonly<{
  next: string;
  requestMagicLink: RequestMagicLink;
}>;

type ElementLookup = (id: string) => HTMLElement | null;

export function getInvalidSignInFocusTarget(
  fieldError: string | null,
  getElementById: ElementLookup = (id) => document.getElementById(id),
) {
  return fieldError ? getElementById("email") : null;
}

export function SignInForm({ next, requestMagicLink }: SignInFormProperties) {
  const [state, action, pending] = useActionState(requestMagicLink, initialSignInState);

  useFocusInvalidControl(state.fieldError, () => getInvalidSignInFocusTarget(state.fieldError));

  return <SignInFormView action={action} next={next} pending={pending} {...state} />;
}
