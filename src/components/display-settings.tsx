"use client";

import { CONTRASTS, TEXT_SIZES, useContrast, useTextSize } from "@/lib/display";
import { RadioChip } from "./ui";

/** Contrast and text size. Each choice shows at once. */
export function DisplaySettings() {
  const [contrast, setContrast] = useContrast();
  const [text, setText] = useTextSize();
  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="field-label">Contrast</legend>
        <div className="grid grid-cols-3 gap-2">
          {CONTRASTS.map(([value, label]) => (
            <RadioChip key={value} name="contrast" checked={contrast === value} onChange={() => setContrast(value)}>{label}</RadioChip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="field-label">Text size</legend>
        <div className="grid grid-cols-3 gap-2">
          {TEXT_SIZES.map(([value, label]) => (
            <RadioChip key={value} name="text-size" checked={text === value} onChange={() => setText(value)}>{label}</RadioChip>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
