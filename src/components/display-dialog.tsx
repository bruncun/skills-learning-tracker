"use client";

import { CONTRASTS, MOTIONS, SHORTCUT_CHOICES, TEXT_SIZES, useContrast, useMotion, useShortcutChoice, useTextSize } from "@/lib/display";
import { SHORTCUTS } from "@/lib/shortcuts";
import { Choice, Modal } from "./ui";

/** Each choice applies at once. */
export function DisplayDialog({ onClose }: { onClose: () => void }) {
  const [contrast, setContrast] = useContrast();
  const [text, setText] = useTextSize();
  const [motion, setMotion] = useMotion();
  const [shortcuts, setShortcuts] = useShortcutChoice();
  return (
    <Modal title="Accessibility" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <Choice legend="Contrast" options={CONTRASTS} value={contrast} onChange={setContrast} />
        <Choice legend="Text size" options={TEXT_SIZES} value={text} onChange={setText} />
        <Choice legend="Motion" options={MOTIONS} value={motion} onChange={setMotion} />
        <Choice legend="Keyboard shortcuts" options={SHORTCUT_CHOICES} value={shortcuts} onChange={setShortcuts} />
        {shortcuts === "on" && (
          <dl aria-label="Shortcuts in the app" className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm max-md:hidden">
            {SHORTCUTS.map(([key, does]) => (
              <div key={key} className="flex items-center gap-3">
                <dt><kbd className="font-heading flex size-7 items-center justify-center rounded-md bg-rest font-semibold uppercase in-data-[contrast=more]:border in-data-[contrast=more]:border-border">{key}</kbd></dt>
                <dd className="text-text-secondary">{does}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Modal>
  );
}
