import type { ReactNode } from "react";

export function DashboardSection({
  action,
  children,
  className = "",
  title,
  titleAs: Title = "h2",
}: Readonly<{
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  title: string;
  titleAs?: "h1" | "h2";
}>) {
  return (
    <section className={className} aria-label={title}>
      <SectionHeader action={action} title={title} titleAs={Title} />
      {children}
    </section>
  );
}

export function SectionHeader({
  action,
  supportingText,
  title,
  titleAs: Title = "h2",
}: Readonly<{
  action?: ReactNode;
  supportingText?: ReactNode;
  title: string;
  titleAs?: "h1" | "h2";
}>) {
  return (
    <header className="mb-5 flex items-center justify-between gap-4">
      <div>
        <Title className="font-[family-name:var(--font-heading)] text-2xl font-bold leading-[var(--leading-snug)]">
          {title}
        </Title>
        {supportingText ? (
          <p className="m-0 mt-1 text-sm text-[var(--color-text-secondary)]">{supportingText}</p>
        ) : null}
      </div>
      {action}
    </header>
  );
}
