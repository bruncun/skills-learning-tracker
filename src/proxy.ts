import { NextResponse, type NextRequest } from "next/server";

import { getSafeReturnPath } from "@/features/auth/return-path";
import { copyResponseCookies, refreshSupabaseSession } from "@/lib/supabase/proxy";

const publicPaths = new Set(["/", "/sign-in", "/auth/callback"]);

export async function proxy(request: NextRequest) {
  const { claims, response } = await refreshSupabaseSession(request);
  const { pathname, search } = request.nextUrl;
  const isPublicPath = publicPaths.has(pathname);

  if (!claims && !isPublicPath) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("next", getSafeReturnPath(`${pathname}${search}`));
    return copyResponseCookies(response, NextResponse.redirect(signInUrl));
  }

  if (claims && pathname === "/sign-in") {
    return copyResponseCookies(
      response,
      NextResponse.redirect(
        new URL(getSafeReturnPath(request.nextUrl.searchParams.get("next")), request.url),
      ),
    );
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
