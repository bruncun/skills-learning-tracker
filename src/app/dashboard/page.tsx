import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { DashboardConfirmation } from "@/components/dashboard-confirmation/dashboard-confirmation";
import { TopBar } from "@/components/top-bar/top-bar";
import { signOut } from "@/lib/auth/actions";

export default function DashboardPage() {
  return (
    <AppShell header={<TopBar brand={<BrandLockup />} />}>
      <DashboardConfirmation signOutAction={signOut} />
    </AppShell>
  );
}
