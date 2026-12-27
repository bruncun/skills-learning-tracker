// Tells Sentry about errors people run into. Sentry's code is only downloaded when
// there is something to report, so it costs nothing on a normal visit.
const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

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

/** `action` says what the person was doing, such as "save session". */
export function report(cause: unknown, action: string, handled = true) {
  const error = toError(cause);
  if (handled) console.error(`Couldn't ${action}:`, error);
  if (!DSN || !navigator.onLine) return;

  // once per page load: a dashboard left open during an outage retries on every focus
  const key = `${action} ${error.name} ${error.message}`;
  if (reported.has(key)) return;
  reported.add(key);

  import("./sentry")
    .then(({ send }) => send(DSN, error, action, handled))
    .catch(() => reported.delete(key)); // no connection; let the next one try again
}
