import { cookies } from "next/headers";
import { parseTab, type Tab, VISITOR_COOKIE } from "./before-paint";
import { toDay } from "./dates";

/** What the server needs to draw the page as this browser would. */
export type Visitor = { today: string; phone: boolean; tab: Tab };

/** From the cookie the browser keeps up to date (before-paint.ts). If it is wrong, the browser corrects the page. */
export async function readVisitor(): Promise<Visitor> {
  const [timeZone, phone, tab] = ((await cookies()).get(VISITOR_COOKIE)?.value ?? "").split("|");
  return { today: todayIn(timeZone), phone: phone === "phone", tab: parseTab(tab) };
}

function todayIn(timeZone: string) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || "UTC" }).format();
  } catch {
    return toDay(new Date());
  }
}
