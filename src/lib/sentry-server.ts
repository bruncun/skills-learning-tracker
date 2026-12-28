import { captureException, flush, getClient, init, linkedErrorsIntegration } from "@sentry/node";
import { OPTIONS } from "./sentry-options";

export async function send(dsn: string, error: Error, action: string) {
  if (!getClient()) {
    init({
      dsn,
      ...OPTIONS,
      integrations: [linkedErrorsIntegration()],
      includeServerName: false,
    });
  }
  captureException(error, { captureContext: { tags: { action, side: "server" } } });
  await flush(3000); // the server can be paused as soon as this returns
}
