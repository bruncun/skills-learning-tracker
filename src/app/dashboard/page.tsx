import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { Button } from "@/components/ui";
import { SkillsOverview } from "@/features/skills/skills-overview";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

import { createSkill, listSkills, removeSkill, signOut, updateSkill } from "./actions";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/sign-in");

  return (
    <AppShell
      header={
        <TopBar
          brand={<BrandLockup />}
          endContent={
            <>
              <span
                aria-label={`Signed in as ${data.user.email ?? "your account"}`}
                className="grid size-9 place-items-center rounded-full bg-[var(--color-accent)] font-semibold text-[#001b13]"
              >
                {(data.user.email?.slice(0, 1) ?? "U").toUpperCase()}
              </span>
              <form action={signOut}>
                <Button size="compact" type="submit" variant="secondary">
                  Sign out
                </Button>
              </form>
            </>
          }
        />
      }
      mainLabel="Dashboard"
    >
      <SkillsOverview
        adapter={{
          list: listSkills,
          create: createSkill,
          update: updateSkill,
          remove: removeSkill,
        }}
        title="Dashboard"
      />
    </AppShell>
  );
}
