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
      return { email, fieldError: null, message: signInCopy.providerFailure, status: "error" };
    }

    return { email, fieldError: null, message: signInCopy.sentConfirmation, status: "sent" };
  } catch {
    return { email, fieldError: null, message: signInCopy.providerFailure, status: "error" };
  }
}
