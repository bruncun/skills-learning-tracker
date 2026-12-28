/** What both the browser and the server tell Sentry, and what they never do. */
export const OPTIONS = {
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV,
  release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
  // The defaults record clicks, requests and console output, which can hold what people typed: buttons
  // are labelled with their skill names. So each side names the few it needs.
  defaultIntegrations: false as const,
  dataCollection: { userInfo: false, cookies: false, urlQueryParams: false, httpBodies: [] },
};
