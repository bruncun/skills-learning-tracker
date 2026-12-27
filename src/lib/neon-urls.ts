// Public addresses: data is protected by row-level security (db/schema.sql).
export const NEON_AUTH_URL =
  process.env.NEXT_PUBLIC_NEON_AUTH_URL ??
  "https://ep-still-waterfall-blqgyq3n.neonauth.c-17.us-east-1.aws.neon.tech/neondb/auth";
export const NEON_DATA_API_URL =
  process.env.NEXT_PUBLIC_NEON_DATA_API_URL ??
  "https://ep-still-waterfall-blqgyq3n.apirest.c-17.us-east-1.aws.neon.tech/neondb/rest/v1";

/** Our own address for the auth service; app/api/auth forwards it. */
export const AUTH_PATH = "/api/auth";

/** Everything the dashboard shows (app/api/practice). */
export const PRACTICE_PATH = "/api/practice";
