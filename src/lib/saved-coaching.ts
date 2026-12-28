import { unstable_cache } from "next/cache";
import type { Coaching } from "./coach";

const DAY = 86_400;

class NotWritten extends Error {}

/** The same practice gets the same answer all day. `write` only runs for a new one, and its errors are not kept. */
export function savedCoaching(userId: string, practice: string, write: () => Promise<Coaching>): Promise<Coaching> {
  // Next.js makes the function's text part of the key. The build shortens it differently for the
  // page and the route, so without a fixed text the page would never find what the route saved.
  const run = Object.assign(async () => write(), { toString: () => "coaching" });
  return unstable_cache(run, ["coaching", userId, practice], { revalidate: DAY })();
}

/** What AI already wrote about this practice, or null. Never asks AI, so it can't use up the limits. */
export const findCoaching = (userId: string, practice: string) =>
  savedCoaching(userId, practice, () => Promise.reject(new NotWritten())).catch((error) => {
    if (error instanceof NotWritten) return null;
    throw error;
  });
