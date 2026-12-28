import { useSyncExternalStore } from "react";

// Browsers can refuse storage (private windows, blocked cookies, a full disk). Nothing
// kept there is essential, so a refused value lasts only as long as the page.
type Kind = "local" | "session";
const open = (kind: Kind) => (kind === "local" ? localStorage : sessionStorage);
const refused = new Map<string, string | null>();

export function readStored(kind: Kind, key: string): string | null {
  try {
    return open(kind).getItem(key);
  } catch {
    return refused.get(key) ?? null;
  }
}

/** Null removes it. */
export function store(kind: Kind, key: string, value: string | null) {
  try {
    if (value === null) open(kind).removeItem(key);
    else open(kind).setItem(key, value);
  } catch {
    refused.set(key, value);
  }
  // browsers only tell other tabs; this tells useStored and the theme script here
  window.dispatchEvent(new StorageEvent("storage", { key }));
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
}

/** The stored text, kept up to date with changes from here and from other tabs. */
export const useStored = (kind: Kind, key: string, onServer: string | null = null) =>
  useSyncExternalStore(subscribe, () => readStored(kind, key), () => onServer);
