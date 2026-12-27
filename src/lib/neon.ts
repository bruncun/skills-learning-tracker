import { createClient } from "@neondatabase/neon-js";
import { BetterAuthReactAdapter } from "@neondatabase/neon-js/auth/react/adapters";
import { AUTH_PATH, NEON_AUTH_URL, NEON_DATA_API_URL } from "./neon-urls";

// Through our own domain, so the session cookie is first-party: browsers that block
// third-party cookies would otherwise not keep anyone signed in.
const authUrl = typeof window === "undefined" ? NEON_AUTH_URL : `${window.location.origin}${AUTH_PATH}`;

export const neon = createClient({
  auth: { url: authUrl, adapter: BetterAuthReactAdapter() },
  dataApi: { url: NEON_DATA_API_URL },
});
