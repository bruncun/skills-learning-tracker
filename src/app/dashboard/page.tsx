import { AppShell } from "@/components/app-shell/app-shell";
import { DashboardConfirmation } from "@/components/dashboard-confirmation/dashboard-confirmation";
import { signOut } from "@/lib/auth/actions";

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardConfirmation signOutAction={signOut} />
    </AppShell>
  );
}
