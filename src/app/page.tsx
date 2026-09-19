import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { SkillsOverview } from "@/features/skills/skills-overview";

export default function HomePage() {
  return (
    <AppShell
      header={
        <TopBar brand={<BrandLockup />} endContent={<span aria-label="Guest profile">G</span>} />
      }
      mainLabel="Skills dashboard"
    >
      <SkillsOverview />
    </AppShell>
  );
}
