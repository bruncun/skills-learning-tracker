import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { DashboardConfirmation } from "@/features/auth/dashboard-confirmation";

import { signOut } from "./actions";

export default function DashboardPage() {
  return (
    <AppShell header={<TopBar brand={<BrandLockup />} />}>
      <DashboardConfirmation signOutAction={signOut} />
    </AppShell>
  );
}
