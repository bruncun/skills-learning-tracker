import type { SelectHTMLAttributes } from "react";

type SelectFieldProperties = Readonly<
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
    error?: string;
    hint?: string;
    hideLabel?: boolean;
    id: string;
    label: string;
  }
>;

export function SelectField({
  children,
  error,
  hint,
  hideLabel = false,
  id,
  label,
  required,
  ...properties
}: SelectFieldProperties) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="grid gap-1.5">
      <label
        className={`${hideLabel ? "sr-only" : "font-medium text-[var(--color-text-primary)]"}`}
        htmlFor={id}
      >
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {hint ? (
        <p className="text-sm text-[var(--color-text-secondary)]" id={hintId}>
          {hint}
        </p>
      ) : null}
      <div className="relative">
        <select
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          className="h-11 w-full appearance-none rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 pr-10 text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
          id={id}
          required={required}
          {...properties}
        >
          {children}
        </select>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 size-2 -translate-y-2/3 rotate-45 border-b-2 border-r-2 border-[var(--color-text-secondary)]"
        />
      </div>
      {error ? (
        <p className="text-sm text-[var(--color-error)]" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
