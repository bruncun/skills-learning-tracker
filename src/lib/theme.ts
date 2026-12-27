import { useSyncExternalStore } from "react";
import { signedInHint } from "./signed-in";
import { THEME_KEY } from "./theme-script";

export type Theme = "system" | "light" | "dark";

function read(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

function apply(theme: Theme) {
  if (theme === read()) return;
  const change = () => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
    // the script above and useTheme both listen for this
    window.dispatchEvent(new StorageEvent("storage", { key: THEME_KEY }));
  };
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !document.startViewTransition) change();
  else document.startViewTransition(change);
}

/** Switches now, and remembers the choice on the account when there is one. */
export function setTheme(theme: Theme) {
  apply(theme);
  // the switch has already happened here; if this fails, only other devices miss it
  if (signedInHint()) void saveTheme(theme).catch(() => {});
}

// the database client is loaded only when used, so the guest demo never downloads it
const client = async () => (await import("./neon")).neon;

async function saveTheme(theme: Theme) {
  await (await client()).from("preferences").upsert({ theme }, { onConflict: "user_id" });
}

/** Brings over the choice made on another device. */
export async function loadTheme() {
  try {
    const { data } = await (await client()).from("preferences").select("theme").maybeSingle();
    if (data) apply(data.theme as Theme);
  } catch {
    // keep what this browser had
  }
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
}

export const useTheme = () => useSyncExternalStore(subscribe, read, () => "system" as const);
