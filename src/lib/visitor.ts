import { cookies, headers } from "next/headers";
import { COACH_COOKIE, DEMO_COOKIE, SHAPE_COOKIE, TAB_COOKIE, VISITOR_COOKIE } from "./cookies";
import { toDay } from "./dates";
import { parseShape, type Shape } from "./shape";
import { parseTab, type Tab } from "./tab";

/** What the server needs to draw the page as this browser would. */
export type Visitor = { today: string; phone: boolean; tab: Tab; shape: Shape; changedDemo: boolean; coach: boolean };

/**
 * From cookies the browser keeps up to date (cookies.ts). On a first
 * visit there are none, so it goes by the request. If that is wrong, the browser corrects the page.
 */
export async function readVisitor(): Promise<Visitor> {
  const [jar, request] = await Promise.all([cookies(), headers()]);
  const [timeZone, phone] = jar.get(VISITOR_COOKIE)?.value.split("|") ?? [
    request.get("x-vercel-ip-timezone"),
    /Mobi/.test(request.get("user-agent") ?? "") ? "phone" : "",
  ];
  const today = todayIn(timeZone);
  return {
    today,
    phone: phone === "phone",
    tab: parseTab(jar.get(TAB_COOKIE)?.value),
    shape: parseShape(jar.get(SHAPE_COOKIE)?.value),
    changedDemo: jar.get(DEMO_COOKIE)?.value === today,
    coach: jar.get(COACH_COOKIE)?.value === "on",
  };
}

function todayIn(timeZone?: string | null) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || "UTC" }).format();
  } catch {
    return toDay(new Date());
  }
}
