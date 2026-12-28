import { TAB_KEY } from "./before-paint";
import { store, useStored } from "./storage";

// The phone layout's open tab. It survives a reload, and is also set on <html>
// before the first paint so the placeholder can show the matching tab with CSS.
export type Tab = "today" | "skills" | "history";

export function useTab(): Tab {
  const tab = useStored("session", TAB_KEY);
  return tab === "skills" || tab === "history" ? tab : "today";
}

export function saveTab(tab: Tab) {
  document.documentElement.dataset.tab = tab;
  store("session", TAB_KEY, tab);
}
