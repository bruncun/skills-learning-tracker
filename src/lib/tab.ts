import { setCookie, TAB_COOKIE } from "./cookies";

/** The phone layout's tabs. */
export type Tab = "today" | "skills" | "history";
export const parseTab = (tab?: string): Tab => (tab === "skills" || tab === "history" ? tab : "today");

/** So the server draws the same tab after a reload. */
export const saveTab = (tab: Tab) => setCookie(TAB_COOKIE, tab);
