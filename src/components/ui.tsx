"use client";

import { X } from "lucide-react";
import { AlertDialog, Dialog, DropdownMenu } from "radix-ui";
import { useState } from "react";
import { flushSync } from "react-dom";
import { findOpener, focusOpener } from "@/lib/focus";

const overlay = "fade scrim fixed inset-0 z-40";

export function Modal({ title, wide, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: React.ReactNode }) {
  // Read before the form's first field takes focus, so closing can hand it back.
  const [opener] = useState(findOpener);
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlay} />
        {/* a sheet floating at the bottom on phones, a centered card on larger screens */}
        <div className="fixed inset-0 z-50 flex items-end justify-center p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:items-center md:p-4">
          <Dialog.Content
            aria-describedby={undefined}
            // without a field to start in, the dialog takes focus itself rather than its close button
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              (event.currentTarget as HTMLElement).focus();
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              focusOpener(opener);
            }}
            className={`card sheet @container max-h-[92dvh] w-full scroll-pb-24 overflow-y-auto p-6 outline-none max-md:rounded-[1.75rem] ${wide ? "max-md:max-w-md md:max-w-3xl" : "max-w-md"}`}
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <Dialog.Title className="font-heading text-lg font-semibold">{title}</Dialog.Title>
              <Dialog.Close
                aria-label="Close"
                className="btn btn-quiet btn-sm btn-icon"
              >
                <X className="size-4" />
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
        className={icon ? "btn btn-bare btn-sm btn-icon btn-pill hover:bg-error/10 hover:text-error" : "btn btn-delete btn-lg"}
      >
        {icon ?? label}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={`${overlay} z-[60]`} />
        <AlertDialog.Content className="card pop fixed top-1/2 left-1/2 z-[70] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 p-6">
          <AlertDialog.Title className="font-heading text-lg font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-text-secondary">{body}</AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel className="btn btn-quiet">Keep it</AlertDialog.Cancel>
            <AlertDialog.Action className="btn btn-danger" onClick={onConfirm}>
              {label}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/** One of a set of pills. */
export function RadioChip({ children, className = "", ...input }: { name: string; checked: boolean; onChange: () => void; className?: string; children: React.ReactNode }) {
  return (
    <label className={`chip ${className}`}>
      <input type="radio" className="sr-only" {...input} />
      {children}
    </label>
  );
}

/** One answer out of a few, as pills in a row. In a `tight` one each is as wide as its word, and phones leave out the legend. */
export function Choice<Value extends string>({ legend, options, value, onChange, tight, children }: {
  legend: string;
  options: readonly (readonly [Value, string])[];
  value: Value;
  onChange: (value: Value) => void;
  tight?: boolean;
  /** What a choice asks for next. */
  children?: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className={`field-label ${tight ? "max-md:sr-only" : ""}`}>{legend}</legend>
      <div className={tight ? "flex gap-2" : "grid auto-cols-fr grid-flow-col gap-2"}>
        {options.map(([option, label]) => (
          <RadioChip key={option} name={legend} checked={option === value} onChange={() => onChange(option)} className={tight ? "flex-auto px-0" : ""}>{label}</RadioChip>
        ))}
      </div>
      {children}
    </fieldset>
  );
}

export function MenuContent({ children }: { children: React.ReactNode }) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content align="end" sideOffset={8} className="card pop z-50 min-w-48 p-1.5">{children}</DropdownMenu.Content>
    </DropdownMenu.Portal>
  );
}

/** Goes right after its list. Focus moves to the first row it adds, because the button may be gone by then. */
export function ShowMore({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  function show({ currentTarget: { previousElementSibling: list } }: React.MouseEvent) {
    const before = list?.children.length ?? 0;
    flushSync(onClick);
    list?.children[before]?.querySelector("button")?.focus({ preventScroll: true });
  }
  return <button type="button" className={`btn btn-quiet btn-sm self-center ${className}`} onClick={show}>Show more</button>;
}

/** The label of a field that has to be filled in. The input's own `required` tells screen readers. */
export const RequiredLabel = ({ htmlFor, children }: { htmlFor: string; children: string }) => (
  <div className="flex items-baseline justify-between gap-3">
    <label htmlFor={htmlFor} className="field-label">{children}</label>
    <span aria-hidden className="text-xs text-text-secondary">Required</span>
  </div>
);
