import { after } from "next/server";
import { DEPLOYED, DSN, toError } from "./report";

// In an outage every visit fails the same way, so each server says so once in a while.
const QUIET = 10 * 60_000;
const reported = new Map<string, number>();

/** Sends it to Sentry. Its code is only loaded when there is something to report. */
export async function sendReport(cause: unknown, action: string) {
  if (!DEPLOYED) return;
  const error = toError(cause);
  const key = `${action} ${error.name} ${error.message}`;
  if (Date.now() - (reported.get(key) ?? -Infinity) < QUIET) return;
  reported.set(key, Date.now());
  try {
    const { send } = await import("./sentry-server");
    await send(DSN, error, action);
  } catch (failure) {
    console.error("Couldn't send the report:", failure);
  }
}

/** report() for the server: `action` says what it was doing, such as "read practice". Nobody waits for it. */
export function reportOnServer(cause: unknown, action: string) {
  console.error(`Couldn't ${action}:`, toError(cause).message);
  after(() => sendReport(cause, action));
}
