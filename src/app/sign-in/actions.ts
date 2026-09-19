"use server";

import { headers } from "next/headers";

import { signInCopy, type SignInState } from "@/features/auth/auth-contract";
import { getEmailValidationError } from "@/features/auth/email";
import { getSafeReturnPath } from "@/features/auth/return-path";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requestMagicLink(
  _previousState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const next = getSafeReturnPath(String(formData.get("next") ?? ""));
  const fieldError = getEmailValidationError(email);

  if (fieldError) {
    return { email, fieldError, message: null, status: "error" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const origin = (await headers()).get("origin");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${origin ?? "http://localhost:3000"}/auth/callback?next=${encodeURIComponent(next)}`,
        shouldCreateUser: true,
      },
    });

    if (error) {
      console.error("Supabase magic-link request failed.", {
        code: error.code,
        status: error.status,
      });
      return { email, fieldError: null, message: signInCopy.providerFailure, status: "error" };
    }

    return { email, fieldError: null, message: signInCopy.sentConfirmation, status: "sent" };
  } catch (error) {
    console.error("Magic-link request threw before Supabase returned a response.", {
      name: error instanceof Error ? error.name : "unknown",
    });
    return { email, fieldError: null, message: signInCopy.providerFailure, status: "error" };
  }
}
