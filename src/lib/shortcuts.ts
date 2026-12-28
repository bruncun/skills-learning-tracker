import { useEffect, useRef } from "react";
import { SHORTCUTS_KEY } from "./before-paint";
import { moveInRows } from "./focus";
import { readStored } from "./storage";

/** Single keys for the things people do most. They can be turned off, because speech input and slips can press them by accident. */
export const SHORTCUTS = [
  ["l", "Log a session"],
  ["]", "Next skill"],
  ["[", "Previous skill"],
  ["h", "Session history"],
] as const;
export type Shortcut = (typeof SHORTCUTS)[number][0];

const isShortcut = (key: string): key is Shortcut => SHORTCUTS.some(([shortcut]) => shortcut === key);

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
