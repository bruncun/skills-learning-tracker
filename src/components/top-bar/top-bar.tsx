import type { ReactNode } from "react";

type TopBarProperties = Readonly<{ brand: ReactNode; endContent?: ReactNode }>;

export function TopBar({ brand, endContent }: TopBarProperties) {
  return (
    <div className="min-h-[var(--topbar-height)] border-b border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <div className="mx-auto flex min-h-[var(--topbar-height)] max-w-[var(--page-max-width)] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="min-w-0 font-[family-name:var(--font-heading)] font-semibold">{brand}</div>
        {endContent ? <div className="flex shrink-0 items-center gap-2">{endContent}</div> : null}
      </div>
    </div>
  );
}
