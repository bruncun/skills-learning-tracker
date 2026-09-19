import { AppShell } from "@/components/app-shell/app-shell";
import { signOut } from "@/lib/auth/actions";

export default function DashboardPage() {
  return (
    <AppShell>
      <section aria-labelledby="dashboard-title">
        <p className="eyebrow">Signed in</p>
        <h1 id="dashboard-title">Your dashboard is ready.</h1>
        <p>Your account is protected. Skill tracking will appear here next.</p>
        <form action={signOut}>
          <button type="submit">Sign out</button>
        </form>
      </section>
    </AppShell>
  );
}
