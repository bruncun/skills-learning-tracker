import { parseTab, type Tab, TAB_KEY } from "./before-paint";
import { store, useStored } from "./storage";

// The phone layout's open tab. It survives a reload, and is also set on <html>
// before the first paint so the placeholder can show the matching tab with CSS.
export const useTab = (onServer: Tab) => parseTab(useStored("session", TAB_KEY, onServer));

export function saveTab(tab: Tab) {
  document.documentElement.dataset.tab = tab;
  store("session", TAB_KEY, tab);
}
