import { NEON_AUTH_URL, NEON_DATA_API_URL } from "@/lib/neon-urls";

// The uptime check calls this. Reaching it shows the site is up; it then asks
// whether Neon's sign-in and data services answer. Being turned away (401) counts.
// It can't see a database that fails behind them; people's own errors show that.
async function check(url: string) {
  try {
    const { status } = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    return { up: status < 500, status };
  } catch (error) {
    return { up: false, status: (error as Error).name };
  }
}

export async function GET() {
  const [auth, data] = await Promise.all([
    check(`${NEON_AUTH_URL}/get-session`),
    check(`${NEON_DATA_API_URL}/skills?select=id&limit=1`),
  ]);
  const up = auth.up && data.up;
  return Response.json({ up, auth, data }, {
    status: up ? 200 : 503,
    // A good answer is kept for half an hour: Neon's free plan sleeps when idle, and
    // asking every few minutes could keep it awake and use up the month's hours.
    headers: { "Cache-Control": up ? "public, max-age=0, s-maxage=1800" : "no-store" },
  });
}
