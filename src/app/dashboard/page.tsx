import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { AccountControl } from "@/features/auth/account-control";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

import {
  createSession,
  createSkill,
  getDashboardStreakSummary,
  listSessions,
  listSkills,
  removeSession,
  removeSkill,
  signOut,
  updateSession,
  updateSkill,
} from "./actions";
import { DashboardClient } from "./dashboard-client";

function todayInTimezone(timezone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      day: "2-digit",
      month: "2-digit",
      timeZone: timezone,
      year: "numeric",
    }).formatToParts(new Date());
    const values = Object.fromEntries(
      parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
    );
    return `${values.year}-${values.month}-${values.day}`;
  } catch {
    return todayInTimezone("UTC");
  }
}

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/sign-in");

  const { data: preferences } = await supabase
    .from("user_preferences")
    .select("timezone")
    .maybeSingle();
  const defaultContext = { today: todayInTimezone(preferences?.timezone ?? "UTC") };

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
        defaultSessionContext={defaultContext}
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
        streaks={{ getDashboardSummary: getDashboardStreakSummary }}
      />
    </AppShell>
  );
}
