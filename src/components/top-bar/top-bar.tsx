import type { ReactNode } from "react";

type TopBarProperties = Readonly<{
  action?: ReactNode;
  brand: ReactNode;
  endContent?: ReactNode;
}>;

export function TopBar({ action, brand, endContent }: TopBarProperties) {
  return (
    <div className="min-h-[var(--topbar-height)] border-b border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <div className="mx-auto flex min-h-[var(--topbar-height)] max-w-[var(--page-max-width)] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:flex-nowrap sm:px-6">
        <div className="min-w-0 font-[family-name:var(--font-heading)] font-semibold">{brand}</div>
        {action ? (
          <div className="order-3 w-full sm:order-2 sm:ml-auto sm:w-56">{action}</div>
        ) : null}
        {endContent ? (
          <div className="order-2 flex shrink-0 items-center gap-2 sm:order-3">{endContent}</div>
        ) : null}
      </div>
    </div>
  );
}
