import { THEME_KEY } from "./before-paint";
import { signedInHint } from "./signed-in";
import { readStored, store, useStored } from "./storage";

export type Theme = "system" | "light" | "dark";

const parse = (saved: string | null): Theme => (saved === "light" || saved === "dark" ? saved : "system");

/** Switches this browser only, such as to the choice made on another device. */
export function showTheme(theme: Theme) {
  if (theme === parse(readStored("local", THEME_KEY))) return;
  const change = () => store("local", THEME_KEY, theme); // the script in before-paint.ts hears this and switches
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !document.startViewTransition) change();
  else document.startViewTransition(change);
}

/** Switches now, and remembers the choice on the account when there is one. */
export function setTheme(theme: Theme) {
  showTheme(theme);
  // the switch has already happened here; if this fails, only other devices miss it
  if (signedInHint()) void saveTheme(theme).catch(() => {});
}

async function saveTheme(theme: Theme) {
  const { neon } = await import("./neon");
  await neon.from("preferences").upsert({ theme }, { onConflict: "user_id" });
}

export const useTheme = () => parse(useStored("local", THEME_KEY));
