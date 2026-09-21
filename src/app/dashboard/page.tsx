import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { AccountControl } from "@/features/auth/account-control";
import { createSupabaseStreaksAdapter } from "@/features/streaks/supabase-adapter";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

import {
  createSession,
  createSkill,
  listSessions,
  listSkills,
  removeSession,
  removeSkill,
  signOut,
  updateSession,
  updateSkill,
} from "./actions";
import { DashboardClient } from "./dashboard-client";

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
      <DashboardClient
        skills={{
          list: listSkills,
          create: createSkill,
          update: updateSkill,
          remove: removeSkill,
        }}
        sessions={{
          list: listSessions,
          create: createSession,
          update: updateSession,
          remove: removeSession,
        }}
        streaks={createSupabaseStreaksAdapter(supabase)}
      />
    </AppShell>
  );
}
