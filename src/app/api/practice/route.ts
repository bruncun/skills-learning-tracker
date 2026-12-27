import type { NextRequest } from "next/server";
import type { Practice } from "@/lib/data";
import { answerHeaders, askAuth } from "@/lib/neon-server";
import { NEON_DATA_API_URL } from "@/lib/neon-urls";

const PAGE = 1000;

/**
 * Everything the dashboard shows, in one request. The browser would need three in a
 * row (who are you, may I ask, the data); here they are quick hops next to the database.
 * Reads go out with the person's own token, so row-level security still decides.
 */
export async function GET(request: NextRequest) {
  try {
    const answer = await askAuth(request, "/get-session");
    if (!answer.ok) throw new Error(`auth answered ${answer.status}`);
    const headers = answerHeaders(answer);
    const session = await answer.json();
    if (!session) return Response.json(null, { headers });

    const token = answer.headers.get("set-auth-jwt") ?? session.session.token;
    async function read<Row>(query: string): Promise<Row[]> {
      const rows = await fetch(`${NEON_DATA_API_URL}/${query}`, {
        headers: { authorization: `Bearer ${token}` },
        cache: "no-store",
      });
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
    const practice: Practice = { name: session.user.name, skills, sessions, theme: preferences[0]?.theme ?? null };
    return Response.json(practice, { headers });
  } catch (error) {
    console.error("Couldn't read practice:", error instanceof Error ? error.message : error);
    return Response.json({ message: "Couldn't load your data." }, { status: 502, headers: { "cache-control": "no-store" } });
  }
}
