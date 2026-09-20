import { NextResponse, type NextRequest } from "next/server";

import { getSafeReturnPath } from "@/features/auth/return-path";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const next = getSafeReturnPath(request.nextUrl.searchParams.get("next"));
  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(new URL("/sign-in?error=callback", request.url));
  }

  try {
    const response = NextResponse.redirect(new URL(next, request.url));
    const supabase = await createSupabaseServerClient(response);
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return response;
    }
  } catch {
    // Use the same recovery state for configuration and provider failures.
  }

  return NextResponse.redirect(new URL("/sign-in?error=callback", request.url));
}
