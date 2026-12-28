"use client";

import { CONTRASTS, MOTIONS, SHORTCUT_CHOICES, TEXT_SIZES, useContrast, useMotion, useShortcutChoice, useTextSize } from "@/lib/display";
import { SHORTCUTS } from "@/lib/shortcuts";
import { RadioChip } from "./ui";

function Setting<T extends string>({ legend, options, choice: [chosen, choose] }: { legend: string; options: readonly (readonly [T, string])[]; choice: readonly [T, (value: T) => void] }) {
  return (
    <fieldset>
      <legend className="field-label">{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {options.map(([value, label]) => (
          <RadioChip key={value} name={legend} checked={chosen === value} onChange={() => choose(value)}>{label}</RadioChip>
        ))}
      </div>
    </fieldset>
  );
}

/** Each choice applies at once. */
export function DisplaySettings() {
  const shortcuts = useShortcutChoice();
  return (
    <div className="flex flex-col gap-5">
      <Setting legend="Contrast" options={CONTRASTS} choice={useContrast()} />
      <Setting legend="Text size" options={TEXT_SIZES} choice={useTextSize()} />
      <Setting legend="Motion" options={MOTIONS} choice={useMotion()} />
      <Setting legend="Keyboard shortcuts" options={SHORTCUT_CHOICES} choice={shortcuts} />
      {shortcuts[0] === "on" && (
        <dl aria-label="Shortcuts in the app" className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm max-md:hidden">
          {SHORTCUTS.map(([key, does]) => (
            <div key={key} className="flex items-center gap-3">
              <dt><kbd className="font-heading flex size-7 items-center justify-center rounded-md bg-text-primary/6 font-semibold uppercase in-data-[contrast=more]:border in-data-[contrast=more]:border-border">{key}</kbd></dt>
              <dd className="text-text-secondary">{does}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
