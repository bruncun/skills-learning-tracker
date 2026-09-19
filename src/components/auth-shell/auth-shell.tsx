import type { ReactNode } from "react";

import { Card } from "../ui/card";

type AuthShellProperties = Readonly<{
  brand: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  title: ReactNode;
}>;

export function AuthShell({ brand, children, description, footer, title }: AuthShellProperties) {
  return (
    <main
      aria-label="Authentication"
      className="grid min-h-dvh place-items-center bg-[var(--color-bg-secondary)] p-4 sm:p-6"
    >
      <Card as="section" className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-6 font-[family-name:var(--font-heading)] text-lg font-bold">
            {brand}
          </div>
          <h1 className="font-[family-name:var(--font-heading)] text-2xl font-bold text-[var(--color-text-primary)]">
            {title}
          </h1>
          {description ? (
            <div className="mt-2 text-[var(--color-text-secondary)]">{description}</div>
          ) : null}
        </div>
        {children}
        {footer ? (
          <footer className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">
            {footer}
          </footer>
        ) : null}
      </Card>
    </main>
  );
}
