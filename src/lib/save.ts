export const PRACTICE_PATH = "/api/practice";
/** After this many milliseconds a request counts as failed. Longer than our server waits for Neon, so it has given up by then too. */
export const PATIENCE = 20_000;

/** Sends one change to the database (app/api/practice/[table]). Throws when it isn't saved. */
export async function save(method: "POST" | "PATCH" | "DELETE", path: string, row?: object, prefer = "resolution=merge-duplicates") {
  const answer = await fetch(`${PRACTICE_PATH}/${path}`, {
    method,
    headers: { "content-type": "application/json", prefer },
    body: row && JSON.stringify(row),
    signal: AbortSignal.timeout(PATIENCE),
  });
  if (!answer.ok) throw await answer.json().catch(() => new Error(`saving answered ${answer.status}`));
}
