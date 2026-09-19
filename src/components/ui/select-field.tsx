import type { SelectHTMLAttributes } from "react";

type SelectFieldProperties = Readonly<
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
    error?: string;
    hint?: string;
    id: string;
    label: string;
  }
>;

export function SelectField({
  children,
  error,
  hint,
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
      <label className="font-medium text-[var(--color-text-primary)]" htmlFor={id}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {hint ? (
        <p className="text-sm text-[var(--color-text-secondary)]" id={hintId}>
          {hint}
        </p>
      ) : null}
      <select
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        className="min-h-11 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
        id={id}
        required={required}
        {...properties}
      >
        {children}
      </select>
      {error ? (
        <p className="text-sm text-[var(--color-error)]" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
