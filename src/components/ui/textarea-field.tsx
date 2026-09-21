import type { TextareaHTMLAttributes } from "react";

type TextareaFieldProperties = Readonly<
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
    error?: string;
    hint?: string;
    id: string;
    label: string;
  }
>;

/** A labelled multi-line field with optional guidance and validation feedback. */
export function TextareaField({
  error,
  hint,
  id,
  label,
  required,
  ...properties
}: TextareaFieldProperties) {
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
      <textarea
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        className="min-h-28 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
        id={id}
        required={required}
        {...properties}
      />
      {error ? (
        <p className="text-sm text-[var(--color-error)]" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
