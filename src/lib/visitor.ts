import { cookies } from "next/headers";
import { parseTab, type Tab, VISITOR_COOKIE } from "./before-paint";
import { toDay } from "./dates";
import { parseShape, type Shape, SHAPE_COOKIE } from "./shape";

/** What the server needs to draw the page as this browser would. */
export type Visitor = { today: string; phone: boolean; tab: Tab; shape: Shape };

/** From cookies the browser keeps up to date (before-paint.ts, shape.ts). If it is wrong, the browser corrects the page. */
export async function readVisitor(): Promise<Visitor> {
  const jar = await cookies();
  const [timeZone, phone, tab] = (jar.get(VISITOR_COOKIE)?.value ?? "").split("|");
  return { today: todayIn(timeZone), phone: phone === "phone", tab: parseTab(tab), shape: parseShape(jar.get(SHAPE_COOKIE)?.value) };
}

function todayIn(timeZone: string) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || "UTC" }).format();
  } catch {
    return toDay(new Date());
  }
}
