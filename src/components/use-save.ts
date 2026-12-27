import { useEffect, useRef, useState } from "react";

/** For a form in a dialog: closes it once the save worked, and keeps it open with everything typed if not. */
export function useSave<Input>(onSave: (input: Input) => Promise<boolean>, onClose: (saved?: boolean) => void) {
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const open = useRef(false);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  async function save(input: Input) {
    if (state === "saving") return;
    setState("saving");
    const saved = await onSave(input);
    if (!open.current) return; // closed while saving; the dashboard reports a failure
    if (saved) onClose(true);
    else setState("failed");
  }

  return { save, saving: state === "saving", failed: state === "failed" };
}
