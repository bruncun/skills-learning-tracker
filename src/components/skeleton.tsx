import { Logo } from "./ui";

const Block = ({ className }: { className: string }) => <div className={`rounded-[1.25rem] bg-bg-tertiary/60 motion-safe:animate-pulse ${className}`} />;

/**
 * Holds the page's shape while the session and data load. CSS picks the layout,
 * so it is right from the first paint, before any JavaScript runs.
 */
export function DashboardSkeleton() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">Loading your practice…</p>
      <div className="hidden md:block">
        <div className="border-b border-border-subtle">
          <div className="mx-auto flex h-16 max-w-content items-center justify-between px-8">
            <Logo />
            <Block className="h-11 w-48" />
          </div>
        </div>
        <div className="mx-auto flex max-w-content flex-col gap-5 px-8 py-8">
          <Block className="h-14 w-64" />
          <Block className="h-28" />
          <Block className="h-60" />
          <div className="mt-2 grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="grid grid-cols-2 gap-4"><Block className="h-60" /><Block className="h-60" /></div>
            <Block className="h-60" />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-4 md:hidden">
        <Block className="h-11 w-40" />
        <Block className="h-64" />
        <div className="grid grid-cols-2 gap-3"><Block className="h-24" /><Block className="h-24" /></div>
        <Block className="h-24" />
        <Block className="h-24" />
      </div>
    </div>
  );
}
