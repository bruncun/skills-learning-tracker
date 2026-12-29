import { unstable_cache } from "next/cache";
import type { Coaching } from "./coach";
import { mondayOf } from "./dates";

const DAY = 86_400;

class NotWritten extends Error {}

/** `make` only runs when there is nothing kept yet, and its errors are not kept. */
function kept<T>(name: string, key: string[], days: number, make: () => Promise<T>): Promise<T> {
  // Next.js makes the function's text part of the key. The build shortens it differently for the
  // page and the route, so without a fixed text the page would never find what the route saved.
  const run = Object.assign(async () => make(), { toString: () => name });
  return unstable_cache(run, [name, ...key], { revalidate: days * DAY })();
}

/** The same practice gets the same answer all day, and the first questions of a week stay for all of it. */
export async function savedCoaching(userId: string, practice: string, today: string, write: () => Promise<Coaching>): Promise<Coaching> {
  const coaching = await kept("coaching", [userId, practice], 1, write);
  const questions = await kept("questions", [userId, mondayOf(today)], 7, async () => coaching.questions);
  return { ...coaching, questions: { ...coaching.questions, ...questions } };
}

/** What AI already wrote about this practice, or null. Never asks AI, so it can't use up the limits. */
export const findCoaching = (userId: string, practice: string, today: string) =>
  savedCoaching(userId, practice, today, () => Promise.reject(new NotWritten())).catch((error) => {
    if (error instanceof NotWritten) return null;
    throw error;
  });
