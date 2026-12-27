import { createClient } from "@neondatabase/neon-js";
import { BetterAuthReactAdapter } from "@neondatabase/neon-js/auth/react/adapters";
import { NEON_AUTH_URL, NEON_DATA_API_URL } from "./neon-urls";


export const neon = createClient({
  auth: { url: NEON_AUTH_URL, adapter: BetterAuthReactAdapter() },
  dataApi: { url: NEON_DATA_API_URL },
});
