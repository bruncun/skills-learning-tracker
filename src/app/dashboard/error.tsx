"use client";

import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { Button, InlineFeedback } from "@/components/ui";

export default function DashboardError({ reset }: Readonly<{ error: Error; reset: () => void }>) {
  return (
    <AppShell header={<TopBar brand={<BrandLockup />} />} mainLabel="Dashboard unavailable">
      <section
        className="mx-auto grid max-w-page gap-4 px-4 py-10 sm:px-5"
        aria-labelledby="dashboard-error-title"
      >
        <h1
          className="font-[family-name:var(--font-heading)] text-2xl font-bold"
          id="dashboard-error-title"
        >
          Dashboard unavailable
        </h1>
        <InlineFeedback severity="error">
          We could not load your dashboard. Try again.
        </InlineFeedback>
        <div>
          <Button onClick={reset} variant="secondary">
            Try again
          </Button>
        </div>
      </section>
    </AppShell>
  );
}
