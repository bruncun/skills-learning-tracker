import { cookies, headers } from "next/headers";
import type { Practice } from "./data";
import { NEON_AUTH_URL, NEON_DATA_API_URL } from "./neon-urls";

// The browser only ever talks to our own server, which passes requests on to Neon as the
// signed-in person. The session cookie belongs to our own domain and scripts can't read it.
const COOKIE_PREFIX = "__Secure-neon-auth";
// Only these go along: the host adds its own x-forwarded-host, and Neon refuses any request that carries one.
const REQUEST_HEADERS = ["origin", "referer", "user-agent", "x-forwarded-for"];

// Without a limit, a request Neon never answers would hold up every change after it.
const patience = () => AbortSignal.timeout(8_000);

/** Asks Neon's auth service something for the person making this request. */
export async function askAuth(path: string, body?: object) {
  const incoming = await headers();
  const outgoing = new Headers({ accept: "application/json" });
  for (const name of REQUEST_HEADERS) {
    const value = incoming.get(name);
    if (value) outgoing.set(name, value);
  }
  // browsers leave it out of same-origin reads
  if (!outgoing.has("origin")) outgoing.set("origin", `${incoming.get("x-forwarded-proto") ?? "http"}://${incoming.get("host")}`);
  const session = (incoming.get("cookie") ?? "").split(/;\s*/).filter((cookie) => cookie.startsWith(COOKIE_PREFIX));
  if (session.length) outgoing.set("cookie", session.join("; "));
  if (body) outgoing.set("content-type", "application/json");

  return fetch(NEON_AUTH_URL + path, {
    method: body ? "POST" : "GET",
    headers: outgoing,
    body: body && JSON.stringify(body),
    redirect: "manual",
    cache: "no-store",
    signal: patience(),
  });
}

/** Passes on the cookies Neon set. Only for route handlers and actions: a page can't set cookies. */
export async function keepCookies(answer: Response) {
  const jar = await cookies();
  for (const cookie of answer.headers.getSetCookie()) {
    const [, name, value] = cookie.match(/^([^=]+)=([^;]*)/)!;
    const maxAge = cookie.match(/;\s*max-age=(\d+)/i)?.[1];
    const expires = cookie.match(/;\s*expires=([^;]+)/i)?.[1];
    jar.set(name, decodeURIComponent(value), {
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "lax", // Neon marks it for use across sites; on our own domain it can be stricter
      maxAge: maxAge === undefined ? undefined : Number(maxAge),
      expires: expires && maxAge === undefined ? new Date(expires) : undefined,
    });
  }
}

/** Forgets the session in this browser, whatever Neon says about it. */
export async function dropCookies() {
  const jar = await cookies();
  for (const { name } of jar.getAll()) {
    if (name.startsWith(COOKIE_PREFIX)) jar.set(name, "", { path: "/", secure: true, httpOnly: true, sameSite: "lax", maxAge: 0 });
  }
}

/**
 * Null when nobody is signed in. Neon extends a session as it is used, with a new cookie.
 * A page can't pass that on, so `extend` is for route handlers.
 */
export async function readSession({ extend }: { extend: boolean }) {
  const answer = await askAuth(extend ? "/get-session" : "/get-session?disableRefresh=true");
  if (!answer.ok) throw new Error(`auth answered ${answer.status}`);
  const session = await answer.json();
  if (!session) return null;
  if (extend) await keepCookies(answer);
  return { id: session.user.id as string, name: session.user.name as string, token: answer.headers.get("set-auth-jwt") ?? (session.session.token as string) };
}
export type NeonSession = NonNullable<Awaited<ReturnType<typeof readSession>>>;

/** Asks the database, with the person's own token, so row-level security decides what they get. */
export const askData = ({ token }: NeonSession, path: string, init?: RequestInit) =>
  fetch(`${NEON_DATA_API_URL}/${path}`, { ...init, headers: { ...init?.headers, authorization: `Bearer ${token}` }, cache: "no-store", signal: patience() });

/** Counts one more AI summary for today, unless the person or everyone together had too many. The limits are in db/schema.sql. */
export async function claimSummary(session: NeonSession): Promise<"ok" | "person" | "everyone"> {
  const answer = await askData(session, "rpc/claim_summary", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  if (!answer.ok) throw new Error(`data API answered ${answer.status}`);
  return answer.json();
}

const PAGE = 1000;

/** Everything the dashboard shows. */
export async function readPractice(session: NeonSession): Promise<Practice> {
  async function read<Row>(query: string): Promise<Row[]> {
    const rows = await askData(session, query);
    if (!rows.ok) throw new Error(`data API answered ${rows.status}`);
    return rows.json();
  }

  // in pages, so streaks and totals stay right past the API's row limit
  async function readSessions() {
    const rows: Practice["sessions"] = [];
    for (;;) {
      const page = await read<Practice["sessions"][number]>(
        `sessions?select=id,skill_id,duration_minutes,practiced_on,notes,created_at&order=practiced_on.desc,created_at.desc,id&limit=${PAGE}&offset=${rows.length}`,
      );
      rows.push(...page);
      if (page.length < PAGE) return rows;
    }
  }

  const [skills, sessions, preferences] = await Promise.all([
    read<Practice["skills"][number]>("skills?select=id,name,color,goal_type,goal_hours,created_at&order=created_at"),
    readSessions(),
    // the dashboard works without it
    read<{ theme: NonNullable<Practice["theme"]> }>("preferences?select=theme").catch(() => []),
  ]);
  return { id: session.id, name: session.name, skills, sessions, theme: preferences[0]?.theme ?? null };
}
