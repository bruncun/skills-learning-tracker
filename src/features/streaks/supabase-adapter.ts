import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

import { isStreakStatus, type StreakMetrics, type StreaksContract } from "./domain";

type StreaksClient = SupabaseClient<Database>;
type SkillRow = Database["public"]["Views"]["dashboard_skill_summaries"]["Row"];
type OverallRow = Database["public"]["Views"]["dashboard_overall_streak_summaries"]["Row"];

const unavailable = { ok: false as const, message: "Streaks are unavailable. Try again later." };

function metrics(row: {
  current_streak: number | null;
  longest_streak: number | null;
  streak_status: string | null;
}): StreakMetrics {
  return {
    currentDays: Number(row.current_streak),
    longestDays: Number(row.longest_streak),
    status: isStreakStatus(row.streak_status) ? row.streak_status : "none",
  };
}

export function createSupabaseStreaksAdapter(supabase: StreaksClient): StreaksContract {
  return {
    async getDashboardSummary() {
      const [{ data: skills, error: skillsError }, { data: overall, error: overallError }] =
        await Promise.all([
          supabase.from("dashboard_skill_summaries").select(),
          supabase.from("dashboard_overall_streak_summaries").select().maybeSingle(),
        ]);
      if (skillsError || overallError || !skills || !overall) return unavailable;
      return {
        ok: true,
        value: {
          bySkillId: Object.fromEntries(
            skills.map((row: SkillRow) => [row.skill_id, metrics(row)]),
          ),
          overall: metrics(overall as OverallRow),
        },
      };
    },
  };
}
