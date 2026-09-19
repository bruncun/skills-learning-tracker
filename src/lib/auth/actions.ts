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
    return { email, message: "Enter a valid email address.", status: "error" };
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
      return { email, message: "We could not send a sign-in link. Try again.", status: "error" };
    }

    return { email, message: "Check your email for a sign-in link.", status: "sent" };
  } catch {
    return { email, message: "We could not send a sign-in link. Try again.", status: "error" };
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
