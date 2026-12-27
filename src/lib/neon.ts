import { createClient } from "@neondatabase/neon-js";
import { BetterAuthReactAdapter } from "@neondatabase/neon-js/auth/react/adapters";

// Both URLs are public: data is protected by row-level security (db/schema.sql).
const authUrl =
  process.env.NEXT_PUBLIC_NEON_AUTH_URL ??
  "https://ep-still-waterfall-blqgyq3n.neonauth.c-17.us-east-1.aws.neon.tech/neondb/auth";
const dataApiUrl =
  process.env.NEXT_PUBLIC_NEON_DATA_API_URL ??
  "https://ep-still-waterfall-blqgyq3n.apirest.c-17.us-east-1.aws.neon.tech/neondb/rest/v1";

export const neon = createClient({
  auth: { url: authUrl, adapter: BetterAuthReactAdapter() },
  dataApi: { url: dataApiUrl },
});
