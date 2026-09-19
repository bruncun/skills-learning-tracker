import { Button } from "../ui/button";
import { PageContainer } from "../ui/page-container";

type FormAction = () => void | Promise<void>;

type DashboardConfirmationProperties = Readonly<{ signOutAction?: FormAction }>;

export function DashboardConfirmation({ signOutAction }: DashboardConfirmationProperties) {
  return (
    <PageContainer className="py-12" width="detail">
      <section aria-labelledby="dashboard-title" className="grid gap-4">
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">You’re signed in</p>
        <div className="grid gap-2">
          <h1
            className="font-[family-name:var(--font-heading)] text-3xl font-bold text-[var(--color-text-primary)]"
            id="dashboard-title"
          >
            Your dashboard is ready.
          </h1>
          <p className="text-[var(--color-text-secondary)]">
            Your skills and practice progress will appear here soon.
          </p>
        </div>
        <form action={signOutAction}>
          <Button variant="secondary">Sign out</Button>
        </form>
      </section>
    </PageContainer>
  );
}
