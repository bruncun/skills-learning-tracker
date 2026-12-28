import { connection } from "next/server";
import { readPractice, readSession } from "@/lib/neon-server";
import { reportOnServer } from "@/lib/report-server";

/** The page arrives with the practice in it; this is for reading it again. Null when signed out. */
export async function GET() {
  await connection(); // never answered ahead of time, during the build
  const headers = { "cache-control": "no-store" };
  try {
    const session = await readSession({ extend: true });
    if (!session) return Response.json(null, { headers });
    return Response.json(await readPractice(session), { headers });
  } catch (error) {
    reportOnServer(error, "read practice again");
    return Response.json({ message: "Couldn't load your data." }, { status: 502, headers });
  }
}
