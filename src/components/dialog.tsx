"use client";

import { useEffect, useRef } from "react";

// Native <dialog> gives focus trapping, Escape to close and focus return.
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90dvh] w-[min(28rem,calc(100%-2rem))] rounded-xl border border-border bg-surface p-6 text-text-primary shadow-lg backdrop:bg-black/50"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="size-11 rounded-md text-xl">
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

export const fieldClass = "min-h-11 w-full rounded-md border border-border bg-bg-primary px-3 text-base";
export const primaryButton =
  "min-h-11 rounded-md bg-accent px-4 font-semibold text-bg-primary hover:bg-accent-hover disabled:opacity-60";
export const quietButton = "min-h-11 rounded-md border border-border px-4";
