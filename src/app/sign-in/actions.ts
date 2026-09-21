"use server";

import { headers } from "next/headers";

import { signInCopy, type SignInState } from "@/features/auth/auth-contract";
import { normalizeEmail } from "@/features/auth/email";
import { getSafeReturnPath } from "@/features/auth/return-path";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requestMagicLink(
  _previousState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const emailInput = String(formData.get("email") ?? "");
  const next = getSafeReturnPath(String(formData.get("next") ?? ""));
  const emailResult = normalizeEmail(emailInput);

  if (!emailResult.ok) {
    return {
      email: emailInput.trim(),
      fieldError: emailResult.message,
      message: null,
      status: "error",
    };
  }

  const email = emailResult.value;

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
