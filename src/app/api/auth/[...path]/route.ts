import type { NextRequest } from "next/server";
import { AUTH_PATH, NEON_AUTH_URL } from "@/lib/neon-urls";

// Passes auth requests on to Neon so the session cookie belongs to our own domain.
// A plain rewrite can't do this: the host sends its own x-forwarded-host along, and
// Neon refuses any request that carries one ("Invalid hostname header").
const REQUEST_HEADERS = ["accept", "authorization", "content-type", "origin", "referer", "user-agent", "x-forwarded-for", "x-neon-client-info"];
const RESPONSE_HEADERS = ["content-type", "location", "retry-after", "set-auth-jwt", "set-auth-token"];
const COOKIE_PREFIX = "__Secure-neon-auth";

async function forward(request: NextRequest) {
  const { pathname, search, origin } = request.nextUrl;
  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // browsers leave it out of same-origin reads
  if (!headers.has("origin")) headers.set("origin", origin);
  const cookies = (request.headers.get("cookie") ?? "").split(/;\s*/).filter((cookie) => cookie.startsWith(COOKIE_PREFIX));
  if (cookies.length) headers.set("cookie", cookies.join("; "));

  let answer: Response;
  try {
    answer = await fetch(NEON_AUTH_URL + pathname.slice(AUTH_PATH.length) + search, {
      method: request.method,
      headers,
      body: request.method === "GET" ? undefined : await request.text(),
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return Response.json({ message: "The sign-in service didn't answer. Try again." }, { status: 502 });
  }

  const answered = new Headers({ "cache-control": "no-store" });
  for (const name of RESPONSE_HEADERS) {
    const value = answer.headers.get(name);
    if (value) answered.set(name, value);
  }
  for (const cookie of answer.headers.getSetCookie()) {
    // Neon marks it for use across sites; on our own domain it can be stricter
    answered.append("set-cookie", `${cookie.replace(/;\s*(samesite=\w+|partitioned|domain=[^;]*)/gi, "")}; SameSite=Lax`);
  }
  return new Response(answer.body, { status: answer.status, headers: answered });
}

export { forward as GET, forward as POST };
