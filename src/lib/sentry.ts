import {
  captureException,
  dedupeIntegration,
  type ErrorEvent,
  eventFiltersIntegration,
  getClient,
  httpContextIntegration,
  init,
  linkedErrorsIntegration,
} from "@sentry/browser";
import { OPTIONS } from "./sentry-options";
import { withoutQuery } from "./without-query";

/** Password reset links carry a secret in the address, so no address keeps its query. */
export function scrub(event: ErrorEvent): ErrorEvent {
  const { request } = event;
  if (request?.url) request.url = withoutQuery(request.url);
  if (request?.headers?.Referer) request.headers.Referer = withoutQuery(request.headers.Referer);
  return event;
}

export function send(dsn: string, error: Error, action: string, handled: boolean) {
  if (!getClient()) {
    init({
      dsn,
      ...OPTIONS,
      integrations: [
        eventFiltersIntegration(),
        linkedErrorsIntegration(),
        dedupeIntegration(),
        httpContextIntegration(),
      ],
      denyUrls: [/^(chrome|moz|safari(-web)?)-extension:/],
      beforeSend: scrub,
    });
  }
  captureException(error, { mechanism: { type: "generic", handled }, captureContext: { tags: { action } } });
}
