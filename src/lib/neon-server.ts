import type { NextRequest } from "next/server";
import { NEON_AUTH_URL } from "./neon-urls";

// For route handlers: talks to Neon's auth service for the browser, so the session
// cookie belongs to our own domain. Only these headers go along: the host adds its own
// x-forwarded-host, and Neon refuses any request that carries one.
const REQUEST_HEADERS = ["accept", "authorization", "content-type", "origin", "referer", "user-agent", "x-forwarded-for", "x-neon-client-info"];
const COOKIE_PREFIX = "__Secure-neon-auth";

export async function askAuth(request: NextRequest, path: string) {
  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // browsers leave it out of same-origin reads
  if (!headers.has("origin")) headers.set("origin", request.nextUrl.origin);
  const cookies = (request.headers.get("cookie") ?? "").split(/;\s*/).filter((cookie) => cookie.startsWith(COOKIE_PREFIX));
  if (cookies.length) headers.set("cookie", cookies.join("; "));

  return fetch(NEON_AUTH_URL + path, {
    method: request.method,
    headers,
    body: request.method === "GET" ? undefined : await request.text(),
    redirect: "manual",
    cache: "no-store",
  });
}

/** Headers for our own answer, with any cookies Neon set. */
export function answerHeaders(answer: Response) {
  const headers = new Headers({ "cache-control": "no-store" });
  for (const cookie of answer.headers.getSetCookie()) {
    // Neon marks it for use across sites; on our own domain it can be stricter
    headers.append("set-cookie", `${cookie.replace(/;\s*(samesite=\w+|partitioned|domain=[^;]*)/gi, "")}; SameSite=Lax`);
  }
  return headers;
}
