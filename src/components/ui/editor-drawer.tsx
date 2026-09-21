import { Dialog } from "@base-ui/react";
import type { ReactNode } from "react";

type EditorDrawerProperties = Readonly<{
  children: ReactNode;
  description?: ReactNode;
  footer: ReactNode;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: ReactNode;
}>;

/** A controlled modal drawer for dashboard editors. */
export function EditorDrawer({
  children,
  description,
  footer,
  onOpenChange,
  open,
  title,
}: EditorDrawerProperties) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/42 backdrop-blur-[3px]" />
        <Dialog.Viewport className="pointer-events-none fixed inset-0 flex justify-stretch sm:justify-end">
          <Dialog.Popup className="pointer-events-auto flex h-full w-full flex-col overflow-hidden bg-[var(--color-surface)] shadow-lg sm:w-[min(100%,30rem)]">
            <div className="shrink-0 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-5">
              <Dialog.Title className="font-[family-name:var(--font-heading)] text-xl font-semibold leading-[var(--leading-normal)]">
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className="sr-only">{description}</Dialog.Description>
              )}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
            <div className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-5">
              {footer}
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
