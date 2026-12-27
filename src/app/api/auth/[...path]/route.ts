import type { NextRequest } from "next/server";
import { answerHeaders, askAuth } from "@/lib/neon-server";
import { AUTH_PATH } from "@/lib/neon-urls";

const RESPONSE_HEADERS = ["content-type", "location", "retry-after", "set-auth-jwt", "set-auth-token"];

/** Passes auth requests on to Neon. */
async function forward(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let answer: Response;
  try {
    answer = await askAuth(request, pathname.slice(AUTH_PATH.length) + search);
  } catch {
    return Response.json({ message: "The sign-in service didn't answer. Try again." }, { status: 502 });
  }
  const headers = answerHeaders(answer);
  for (const name of RESPONSE_HEADERS) {
    const value = answer.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(answer.body, { status: answer.status, headers });
}

export { forward as GET, forward as POST };
