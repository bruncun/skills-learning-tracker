import { captureException, flush, getClient, init, linkedErrorsIntegration } from "@sentry/node";

export async function send(dsn: string, error: Error, action: string) {
  if (!getClient()) {
    init({
      dsn,
      environment: process.env.NEXT_PUBLIC_VERCEL_ENV,
      release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
      // The defaults record requests, console output and outgoing addresses, which can hold what people typed.
      defaultIntegrations: false,
      integrations: [linkedErrorsIntegration()],
      includeServerName: false,
      dataCollection: { userInfo: false, cookies: false, urlQueryParams: false, httpBodies: [] },
    });
  }
  captureException(error, { captureContext: { tags: { action, side: "server" } } });
  await flush(3000); // the server can be paused as soon as this returns
}
