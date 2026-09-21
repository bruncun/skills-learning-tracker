import { AlertDialog } from "@base-ui/react";
import type { ReactNode } from "react";

import { Button } from "./button";
import { InlineFeedback } from "./inline-feedback";

export function ConfirmationDialog({
  children,
  confirmLabel,
  description,
  error,
  onConfirm,
  onOpenChange,
  open,
  pending,
  title,
}: Readonly<{
  children?: ReactNode;
  confirmLabel: string;
  description: string;
  error: string | null;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  pending: boolean;
  title: string;
}>) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 bg-black/42 backdrop-blur-[3px]" />
        <AlertDialog.Viewport className="pointer-events-none fixed inset-0 flex justify-center">
          <AlertDialog.Popup className="pointer-events-auto m-4 h-fit w-[min(100%,30rem)] self-center overflow-auto rounded-[var(--radius-lg)] bg-[var(--color-surface)] p-6 shadow-lg">
            <AlertDialog.Title className="font-[family-name:var(--font-heading)] text-xl font-semibold leading-[var(--leading-normal)]">
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-3 text-[var(--color-text-secondary)]">
              {description}
            </AlertDialog.Description>
            {children}
            {error ? <InlineFeedback severity="error">{error}</InlineFeedback> : null}
            {pending ? (
              <p className="sr-only" role="status">
                Working…
              </p>
            ) : null}
            <div className="mt-5 flex justify-end gap-3 pt-5">
              <AlertDialog.Close
                render={
                  <Button disabled={pending} variant="ghost">
                    Cancel
                  </Button>
                }
              />
              <Button disabled={pending} type="button" variant="destructive" onClick={onConfirm}>
                {pending ? "Deleting…" : confirmLabel}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
