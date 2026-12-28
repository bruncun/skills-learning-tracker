"use client";

import { X } from "lucide-react";
import { AlertDialog, Dialog, DropdownMenu } from "radix-ui";
import { useState } from "react";

const overlay = "fade fixed inset-0 z-40 bg-black/60 backdrop-blur-sm";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  // Read before the form's first field takes focus, so closing can hand it back.
  const [opener] = useState(() => document.activeElement);
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlay} />
        {/* a bottom sheet on phones, a centered card on larger screens */}
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4">
          <Dialog.Content
            aria-describedby={undefined}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (opener instanceof HTMLElement) opener.focus();
            }}
            className="card sheet max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-b-none p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:rounded-b-[1.25rem]"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <Dialog.Title className="font-heading text-xl font-bold">{title}</Dialog.Title>
              <Dialog.Close
                aria-label="Close"
                className="round-button text-text-secondary hover:bg-bg-tertiary"
              >
                <X className="size-5" />
              </Dialog.Close>
            </div>
            {children}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ConfirmButton({
  label,
  title,
  body,
  onConfirm,
  icon,
}: {
  label: string;
  title: string;
  body: string;
  onConfirm: () => void;
  /** Shown in place of the label, for tight spots. */
  icon?: React.ReactNode;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger
        type="button"
        aria-label={icon ? label : undefined}
        className={icon ? "round-button text-text-secondary -outline-offset-2 hover:bg-error/10 hover:text-error" : "btn text-error hover:bg-error/10"}
      >
        {icon ?? label}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={`${overlay} z-[60]`} />
        <AlertDialog.Content className="card pop fixed top-1/2 left-1/2 z-[70] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 p-6">
          <AlertDialog.Title className="font-heading text-lg font-bold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-text-secondary">{body}</AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel className="btn btn-quiet">Keep it</AlertDialog.Cancel>
            <AlertDialog.Action className="btn bg-error text-bg-primary" onClick={onConfirm}>
              {label}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/** A skill's color, next to its name. */
export function Dot({ color, className = "size-3" }: { color: string; className?: string }) {
  return <span aria-hidden data-mask="shape" className={`shrink-0 rounded-full ${className}`} style={{ background: color }} />;
}

/** One of a set of pills. */
export function RadioChip({ children, ...input }: { name: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label className="chip">
      <input type="radio" className="sr-only" {...input} />
      {children}
    </label>
  );
}

export function MenuContent({ children }: { children: React.ReactNode }) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content align="end" sideOffset={8} className="card pop z-50 min-w-48 p-1.5">{children}</DropdownMenu.Content>
    </DropdownMenu.Portal>
  );
}

export const EmptyCard = ({ children }: { children: string }) => <p className="card p-6 text-center text-text-secondary">{children}</p>;

export const ShowMore = ({ onClick }: { onClick: () => void }) => <button type="button" className="btn btn-quiet self-center" onClick={onClick}>Show more</button>;

export function Logo() {
  return (
    <span className="font-heading inline-flex items-center gap-2.5 text-lg font-bold">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill="var(--color-accent)" />
        <path d="M16 8a8 8 0 1 1-7.6 10.5" fill="none" stroke="var(--color-bg-primary)" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      SkillTrack
    </span>
  );
}

export function ProgressRing({ value, color, label, children }: { value: number; color: string; label: string; children: React.ReactNode }) {
  const percent = Math.min(100, Math.max(0, value * 100));
  return (
    <div role="img" aria-label={label} className="relative size-20 shrink-0">
      <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" stroke={color} opacity="0.18" />
        {percent > 0 && (
          <circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            stroke={color}
            pathLength="100"
            strokeDasharray={`${percent} 100`}
            className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-700"
          />
        )}
      </svg>
      <div className="font-heading absolute inset-0 flex items-center justify-center text-sm font-bold">{children}</div>
    </div>
  );
}
