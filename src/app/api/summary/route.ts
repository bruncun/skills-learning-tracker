import { unstable_cache } from "next/cache";
import { headers } from "next/headers";
import { describePractice } from "@/lib/coach";
import { claimSummary, readPractice, readSession } from "@/lib/neon-server";
import { reportOnServer } from "@/lib/report-server";
import { UsedUp, writeCoaching } from "@/lib/summary";
import { readVisitor } from "@/lib/visitor";

const DAY = 86_400;

/** Has AI write about the person's practice. Only for people who turned it on, because it sends their notes to an AI service. */
export async function POST() {
  try {
    const session = await readSession({ extend: true });
    if (!session) return Response.json({ message: "Signed out" }, { status: 401 });
    const [data, { today }] = await Promise.all([readPractice(session), readVisitor()]);
    const practice = describePractice(data, today);
    if (!practice) return Response.json({ message: "Too little practice" }, { status: 422 });

    const credential = (await headers()).get("x-vercel-oidc-token") ?? process.env.AI_GATEWAY_API_KEY;
    if (!credential) throw new Error("no credential for the AI gateway");
    // The same practice gets the same answer all day. Only a new one counts towards the limits.
    const write = unstable_cache(
      async () => {
        const claim = await claimSummary(session);
        if (claim !== "ok") throw new UsedUp(claim);
        return writeCoaching(practice, data.skills, credential);
      },
      ["coaching", session.id, practice],
      { revalidate: DAY },
    );
    return Response.json(await write(), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof UsedUp) {
      // for everyone at once it means heavy use, misuse or an empty credit, which the owner should hear about
      if (error.whose !== "person") reportOnServer(error, "write a summary");
      return Response.json({ message: "Used up" }, { status: 429 });
    }
    reportOnServer(error, "write a summary");
    return Response.json({ message: "The summary couldn't be written." }, { status: 502 });
  }
}
