// Tells Sentry about errors people run into. Sentry's code is only downloaded when
// there is something to report, so it costs nothing on a normal visit.
// The address is public: it can only be used to send reports.
export const DSN =
  process.env.NEXT_PUBLIC_SENTRY_DSN ??
  "https://cdaa0d23689b4e09d3ce9e8b97eef785@o4512675534536704.ingest.us.sentry.io/4512675545350144";
export const DEPLOYED = Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);

const reported = new Set<string>();

/**
 * The database client fails with plain objects. Their `details` can quote what
 * someone typed, so only the code and the message are kept.
 */
export function toError(cause: unknown): Error {
  if (cause instanceof Error) return cause;
  const { code, message } = (cause ?? {}) as { code?: string; message?: string };
  const error = new Error([code, message].filter(Boolean).join(": ") || "Unknown error");
  error.name = "RequestError";
  return error;
}

// What each browser says when a request never got an answer: Safari, Chrome, Firefox.
const DROPPED = /^(Load failed|Failed to fetch|NetworkError when attempting to fetch resource\.)( \(.*\))?$/;

/**
 * The connection was cut or timed out, as when a phone locks or moves between networks.
 * Nothing to fix here: our server reports its own failures, and the uptime check covers the rest.
 */
export const connectionDropped = ({ name, message }: Error) =>
  name === "AbortError" || name === "TimeoutError" || (name === "TypeError" && DROPPED.test(message));

/** `action` says what the person was doing, such as "save session". */
export function report(cause: unknown, action: string, handled = true) {
  const error = toError(cause);
  if (handled) console.error(`Couldn't ${action}:`, error);
  if (!DEPLOYED || !navigator.onLine || connectionDropped(error)) return;

  // once per page load: a dashboard left open during an outage retries on every focus
  const key = `${action} ${error.name} ${error.message}`;
  if (reported.has(key)) return;
  reported.add(key);

  import("./sentry")
    .then(({ send }) => send(DSN, error, action, handled))
    .catch(() => reported.delete(key)); // no connection; let the next one try again
}
