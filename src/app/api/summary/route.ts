import { unstable_cache } from "next/cache";
import { headers } from "next/headers";
import { claimSummary, readPractice, readSession } from "@/lib/neon-server";
import { reportOnServer } from "@/lib/report-server";
import { describePractice, UsedUp, writeSummary } from "@/lib/summary";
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
    // Asking again the same day gets the same one. Only a new one counts towards the limits.
    const write = unstable_cache(
      async () => {
        const claim = await claimSummary(session);
        if (claim !== "ok") throw new UsedUp(claim);
        return writeSummary(practice, credential);
      },
      ["summary", session.id, today],
      { revalidate: DAY },
    );
    return Response.json({ text: await write() }, { headers: { "cache-control": "no-store" } });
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
