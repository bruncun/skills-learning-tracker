import { AppShell } from "@/components/app-shell/app-shell";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { AccountControl } from "@/features/auth/account-control";
import { isoLocalDateAtTimezone } from "@/lib/local-date";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SessionTimerProvider, TimerIndicator } from "@/features/timer/session-timer";

import {
  createSession,
  createSkill,
  getDashboardStreakSummary,
  listHeatmapActivity,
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

  const { data: preferences } = await supabase
    .from("user_preferences")
    .select("timezone")
    .maybeSingle();
  const defaultContext = {
    today: isoLocalDateAtTimezone(new Date(), preferences?.timezone ?? "UTC"),
  };

  return (
    <SessionTimerProvider>
      <AppShell
        header={
          <TopBar
            brand={<BrandLockup />}
            endContent={
              <>
                <TimerIndicator />
                <AccountControl
                  authenticatedEmail={data.user.email ?? "your account"}
                  signOutAction={signOut}
                />
              </>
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
          heatmap={{ listActivity: listHeatmapActivity }}
          heatmapContext={{ today: defaultContext.today, timezone: preferences?.timezone ?? "UTC" }}
        />
      </AppShell>
    </SessionTimerProvider>
  );
}
