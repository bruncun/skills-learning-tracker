"use client";

import { useActionState } from "react";

import { initialSignInState, type RequestMagicLink } from "./auth-contract";
import { SignInFormView } from "./sign-in-form-view";

type SignInFormProperties = Readonly<{
  next: string;
  requestMagicLink: RequestMagicLink;
}>;

export function SignInForm({ next, requestMagicLink }: SignInFormProperties) {
  const [state, action, pending] = useActionState(requestMagicLink, initialSignInState);

  return <SignInFormView action={action} next={next} pending={pending} {...state} />;
}
