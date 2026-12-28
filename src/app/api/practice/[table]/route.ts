import type { NextRequest } from "next/server";
import { askData, readSession } from "@/lib/neon-server";
import { reportOnServer } from "@/lib/report-server";

const TABLES = ["skills", "sessions", "preferences"];

/**
 * Passes a change on to the database. A route rather than a server action: actions wait
 * in line with navigation, and a tab left open during a release could no longer save.
 */
async function change(request: NextRequest, { params }: RouteContext<"/api/practice/[table]">) {
  const { table } = await params;
  if (!TABLES.includes(table)) return Response.json({ message: "Not found" }, { status: 404 });
  try {
    const session = await readSession({ extend: true });
    if (!session) return Response.json({ message: "Signed out" }, { status: 401 });
    const answer = await askData(session, table + request.nextUrl.search, {
      method: request.method,
      headers: { "content-type": "application/json", prefer: request.headers.get("prefer") ?? "" },
      body: (await request.text()) || undefined,
    });
    return answer.ok ? new Response(null, { status: 204 }) : new Response(answer.body, { status: answer.status });
  } catch (error) {
    reportOnServer(error, `save to ${table}`);
    return Response.json({ message: "The database didn't answer." }, { status: 502 });
  }
}

export { change as POST, change as PATCH, change as DELETE };
