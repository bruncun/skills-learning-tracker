import { unstable_cache } from "next/cache";
import { headers } from "next/headers";
import { readPractice, readSession } from "@/lib/neon-server";
import { reportOnServer } from "@/lib/report-server";
import { describePractice, writeSummary } from "@/lib/summary";
import { readVisitor } from "@/lib/visitor";

const DAY = 86_400;

/** Has a summary written of the person's last four weeks. Only when they ask, because it sends their notes to an AI service. */
export async function POST() {
  try {
    const session = await readSession({ extend: true });
    if (!session) return Response.json({ message: "Signed out" }, { status: 401 });
    const [data, { today }] = await Promise.all([readPractice(session), readVisitor()]);
    const practice = describePractice(data, today);
    if (!practice) return Response.json({ message: "Nothing to sum up" }, { status: 422 });

    const credential = (await headers()).get("x-vercel-oidc-token") ?? process.env.AI_GATEWAY_API_KEY;
    if (!credential) throw new Error("no credential for the AI gateway");
    // One a day for each person: asking again gets the same one, so nobody can use up everyone's credit.
    const write = unstable_cache(() => writeSummary(practice, credential), ["summary", session.id, today], { revalidate: DAY });
    return Response.json({ text: await write() }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    reportOnServer(error, "write a summary");
    return Response.json({ message: "The summary couldn't be written." }, { status: 502 });
  }
}
