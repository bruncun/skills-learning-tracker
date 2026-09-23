import type { ReactNode } from "react";

type TopBarProperties = Readonly<{
  action?: ReactNode;
  brand: ReactNode;
  endContent?: ReactNode;
}>;

export function TopBar({ action, brand, endContent }: TopBarProperties) {
  return (
    <div className="min-h-[var(--topbar-height)] border-b border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <div className="mx-auto flex min-h-[var(--topbar-height)] max-w-[var(--page-max-width)] items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <div
          className={`min-w-0 shrink-0 font-[family-name:var(--font-heading)] font-semibold ${action ? "max-[539px]:w-8 max-[539px]:overflow-hidden" : ""}`}
        >
          {brand}
        </div>
        {action ? <div className="ml-auto shrink-0">{action}</div> : null}
        {endContent ? (
          <div
            className={`flex shrink-0 items-center gap-2 ${action ? "max-[359px]:[&>span]:sr-only" : "ml-auto"}`}
          >
            {endContent}
          </div>
        ) : null}
      </div>
    </div>
  );
}
