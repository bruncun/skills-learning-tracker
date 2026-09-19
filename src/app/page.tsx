import { AppShell } from "@/components/app-shell/app-shell";
import { PageContainer } from "@/components/ui/page-container";

export default function HomePage() {
  return (
    <AppShell>
      <PageContainer className="py-12">
        <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold">
          Skills Learning Tracker
        </h1>
      </PageContainer>
    </AppShell>
  );
}
