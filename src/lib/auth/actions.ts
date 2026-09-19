"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { getSafeReturnPath } from "./return-path";
import type { SignInState } from "./types";
import { createSupabaseServerClient } from "../supabase/server";

export async function requestMagicLink(
  _previousState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const next = getSafeReturnPath(String(formData.get("next") ?? ""));

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { email, fieldError: "Enter a valid email address.", message: null, status: "error" };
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
      return {
        email,
        fieldError: null,
        message: "We couldn’t send your link just now. Try again.",
        status: "error",
      };
    }

    return {
      email,
      fieldError: null,
      message: "Your sign-in link is on its way. Check your inbox to keep going.",
      status: "sent",
    };
  } catch {
    return {
      email,
      fieldError: null,
      message: "We couldn’t send your link just now. Try again.",
      status: "error",
    };
  }
}

export async function signOut() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } finally {
    redirect("/sign-in");
  }
}
