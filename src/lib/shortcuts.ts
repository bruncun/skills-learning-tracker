import { useEffect, useRef } from "react";
import { readStored } from "./storage";
import { SHORTCUTS_KEY } from "./before-paint";

/** Single keys for the things people do most. They can be turned off, because speech input and slips can press them by accident. */
export const SHORTCUTS = [
  ["l", "Log a session"],
  ["t", "Start or open the timer"],
  ["p", "Pause or resume the timer"],
  ["]", "Next skill"],
  ["[", "Previous skill"],
  ["d", "Dashboard"],
  ["h", "Session history"],
  ["?", "These settings"],
] as const;
export type Shortcut = (typeof SHORTCUTS)[number][0];

const isShortcut = (key: string): key is Shortcut => SHORTCUTS.some(([shortcut]) => shortcut === key);

/** Up and Down between the rows of a session list. */
function moveInRows(event: KeyboardEvent) {
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  const list = step && document.activeElement?.closest("[data-rows]");
  if (!list) return;
  const rows = [...list.querySelectorAll("button")];
  const next = rows[rows.indexOf(document.activeElement as HTMLButtonElement) + step];
  event.preventDefault();
  next?.focus();
}

/** Listens while the dashboard is open, but not while someone is typing or a form or menu is up. */
export function useShortcuts(act: (key: Shortcut) => void) {
  const latest = useRef(act);
  useEffect(() => {
    latest.current = act;
  });
  useEffect(() => {
    function press(event: KeyboardEvent) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog], [role=menu], [role=listbox]")) return;
      if (document.querySelector("[role=dialog], [role=alertdialog], [role=menu], [role=listbox]")) return;
      moveInRows(event);
      const key = event.key.toLowerCase();
      if (event.repeat || !isShortcut(key) || readStored("local", SHORTCUTS_KEY) === "off") return;
      event.preventDefault();
      latest.current(key);
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
}
