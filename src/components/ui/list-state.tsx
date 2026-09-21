import { Button } from "./button";

export function ListState({
  emptyMessage,
  error,
  loadingLabel,
  onRetry,
}: Readonly<{
  emptyMessage: string;
  error: string | null;
  loadingLabel?: string;
  onRetry: () => void;
}>) {
  if (error)
    return (
      <div className="flex min-h-[143px] flex-col items-center justify-center gap-4 text-center">
        <p className="m-0 text-[var(--color-error)]" role="alert">
          {error}
        </p>
        <Button size="compact" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  if (loadingLabel)
    return (
      <p
        className="flex min-h-[143px] items-center justify-center text-center text-[var(--color-text-secondary)]"
        role="status"
      >
        {loadingLabel}
      </p>
    );
  return (
    <p className="flex min-h-[143px] items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-8 text-center text-[var(--color-text-secondary)]">
      {emptyMessage}
    </p>
  );
}
