import type { ReactNode } from "react";

type AppShellProperties = Readonly<{
  children: ReactNode;
  header?: ReactNode;
  mainLabel?: string;
}>;

export function AppShell({ children, header, mainLabel = "Main content" }: AppShellProperties) {
  return (
    <div className="min-h-dvh bg-[var(--color-bg-primary)]">
      <a
        className="absolute left-4 top-4 z-10 -translate-y-24 rounded-[var(--radius-md)] bg-[var(--color-surface)] px-4 py-2 text-[var(--color-text-primary)] shadow-[var(--shadow-md)] focus:translate-y-0"
        href="#main-content"
      >
        Skip to main content
      </a>
      {header ? <header>{header}</header> : null}
      <main aria-label={mainLabel} id="main-content">
        {children}
      </main>
    </div>
  );
}
