import { readStored, store } from "./storage";

// The phone layout's open tab. It survives a reload, and is also set on <html>
// before the first paint so the placeholder can show the matching tab with CSS.
export type Tab = "today" | "skills" | "history";

const TAB_KEY = "skilltrack:tab";

/** Runs in <head>. */
export const tabScript = `try{document.documentElement.dataset.tab=sessionStorage.getItem("${TAB_KEY}")||"today"}catch(e){}`;

export function savedTab(): Tab {
  const tab = readStored("session", TAB_KEY);
  return tab === "skills" || tab === "history" ? tab : "today";
}

export function saveTab(tab: Tab) {
  document.documentElement.dataset.tab = tab;
  store("session", TAB_KEY, tab);
}
