"use client";

import { SpeedInsights } from "@vercel/speed-insights/next";
import { withoutQuery } from "@/lib/without-query";

/** How fast pages are for real visitors. Live site only, to save the free allowance. */
export function Speed() {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV !== "production") return null;
  return <SpeedInsights beforeSend={(event) => ({ ...event, url: withoutQuery(event.url) })} />;
}
