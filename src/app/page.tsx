import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { SkillsOverview } from "@/features/skills/skills-overview";
import Link from "next/link";

export default function HomePage() {
  return (
    <AppShell
      header={
        <TopBar
          brand={<BrandLockup />}
          endContent={
            <>
              <span
                aria-label="Guest user"
                className="grid size-9 place-items-center rounded-full bg-[var(--color-bg-tertiary)] font-semibold text-[var(--color-text-secondary)]"
              >
                ?
              </span>
              <Link
                className="text-sm font-semibold text-[var(--color-text-primary)] underline decoration-[var(--color-accent)] decoration-2 underline-offset-4 transition-colors hover:text-[var(--color-accent-hover)] hover:decoration-[var(--color-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)]"
                href="/sign-in"
              >
                Sign in
              </Link>
            </>
          }
        />
      }
      mainLabel="Skills dashboard"
    >
      <SkillsOverview />
    </AppShell>
  );
}
