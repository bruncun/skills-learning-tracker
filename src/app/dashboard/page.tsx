import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { AccountControl } from "@/features/auth/account-control";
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
            <AccountControl
              authenticatedEmail={data.user.email ?? "your account"}
              signOutAction={signOut}
            />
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
