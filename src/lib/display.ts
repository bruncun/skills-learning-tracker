import { CONTRAST_KEY, MOTION_KEY, SHORTCUTS_KEY, TEXT_KEY } from "./before-paint";
import { store, useStored } from "./storage";

// Kept in this browser and not on the account: what reads well depends on the screen.
// The script in before-paint.ts hears each change and puts it on <html>, where globals.css reads it.

export const CONTRASTS = [
  ["system", "System"],
  ["standard", "Standard"],
  ["more", "High"],
] as const;
export const TEXT_SIZES = [
  ["standard", "Standard"],
  ["large", "Large"],
  ["largest", "Largest"],
] as const;
export const MOTIONS = [
  ["system", "System"],
  ["full", "Full"],
  ["reduced", "Reduced"],
] as const;
export const SHORTCUT_CHOICES = [
  ["on", "On"],
  ["off", "Off"],
] as const;

/** For movement that CSS doesn't do. True when it should be skipped. */
export const isStill = () => document.documentElement.dataset.motion !== "full";

/** A stored choice, or the first option when there is none. */
function useChoice<T extends string>(key: string, options: readonly (readonly [T, string])[]) {
  const saved = useStored("local", key);
  const chosen = options.find(([value]) => value === saved) ?? options[0];
  return [chosen[0], (value: T) => store("local", key, value)] as const;
}

export const useContrast = () => useChoice(CONTRAST_KEY, CONTRASTS);
export const useTextSize = () => useChoice(TEXT_KEY, TEXT_SIZES);
export const useMotion = () => useChoice(MOTION_KEY, MOTIONS);
export const useShortcutChoice = () => useChoice(SHORTCUTS_KEY, SHORTCUT_CHOICES);
