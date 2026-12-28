// What the browser tells the server with each request, so the server can draw the page
// this browser needs. Read together in visitor.ts.

/** Time zone, and whether this is a phone. Written by before-paint.ts. */
export const VISITOR_COOKIE = "skilltrack-visitor";
/** The phone layout's open tab. */
export const TAB_COOKIE = "skilltrack-tab";
/** What was on screen last time (shape.ts). */
export const SHAPE_COOKIE = "skilltrack-shape";
/** The day the demo was last changed. The changes themselves stay in the browser. */
export const DEMO_COOKIE = "skilltrack-demo";

/** "on" once the person has let AI read their practice (use-coach.ts). */
export const COACH_COOKIE = "skilltrack-coach";

export const YEAR = 31_536_000;

/** Without a `maxAge`, it goes when the browser closes. */
export function setCookie(name: string, value: string, maxAge?: number) {
  document.cookie = `${name}=${encodeURIComponent(value)};path=/;samesite=lax${maxAge === undefined ? "" : `;max-age=${maxAge}`}`;
}

export function readCookie(name: string) {
  const found = document.cookie.split("; ").find((cookie) => cookie.startsWith(`${name}=`));
  return found && decodeURIComponent(found.slice(name.length + 1));
}
