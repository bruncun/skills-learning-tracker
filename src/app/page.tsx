import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import Link from "next/link";
import { SessionTimerProvider, TimerWidget } from "@/features/timer/session-timer";

import { GuestDashboardClient } from "./dashboard/guest-dashboard-client";

export default function HomePage() {
  return (
    <SessionTimerProvider>
      <AppShell
        header={
          <TopBar
            action={<TimerWidget />}
            brand={<BrandLockup compactOnMobile />}
            endContent={
              <>
                <Link
                  className="text-sm font-semibold text-[var(--color-text-primary)] decoration-[var(--color-accent)] decoration-2 underline-offset-4 transition-colors hover:text-[var(--color-accent-hover)] hover:underline hover:decoration-[var(--color-accent-hover)] focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)]"
                  href="/sign-in"
                >
                  Sign in
                </Link>
                <span
                  aria-label="Guest user"
                  className="grid size-11 place-items-center rounded-full bg-[var(--color-bg-tertiary)] font-semibold text-[var(--color-text-secondary)]"
                >
                  ?
                </span>
              </>
            }
          />
        }
        mainLabel="Skills dashboard"
      >
        <GuestDashboardClient />
      </AppShell>
    </SessionTimerProvider>
  );
}
