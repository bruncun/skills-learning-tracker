import { Button } from "@/components/ui";

type SignOutAction = () => void | Promise<void>;

type DashboardConfirmationProperties = Readonly<{
  signOutAction?: SignOutAction;
}>;

export function DashboardConfirmation({ signOutAction }: DashboardConfirmationProperties) {
  return (
    <section
      aria-labelledby="dashboard-title"
      className="mx-auto grid w-full max-w-2xl gap-6 py-12"
    >
      <div className="grid gap-3">
        <p className="text-sm font-semibold text-[var(--color-accent-strong)]">SkillTrack</p>
        <h1 className="text-balance text-3xl font-bold tracking-tight" id="dashboard-title">
          You’re ready to build momentum.
        </h1>
        <p className="text-pretty text-[var(--color-text-muted)]">
          Your private practice space is ready. Start with a skill and make every session count.
        </p>
      </div>
      <form action={signOutAction}>
        <Button type="submit" variant="secondary">
          Sign out
        </Button>
      </form>
    </section>
  );
}
