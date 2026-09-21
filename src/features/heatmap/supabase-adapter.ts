import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

import type { DailySkillActivity, HeatmapContract } from "./domain";

type HeatmapClient = SupabaseClient<Database>;
type HeatmapRow = Database["public"]["Views"]["heatmap_daily_skill_activity"]["Row"];

const unavailable = {
  ok: false as const,
  message: "Heatmap activity is unavailable. Try again later.",
};

function activity(row: HeatmapRow): DailySkillActivity | null {
  if (
    !row.practice_date ||
    !row.skill_id ||
    !row.skill_name ||
    !row.skill_color ||
    row.total_minutes === null ||
    row.session_count === null
  ) {
    return null;
  }
  return {
    date: row.practice_date,
    skill: { id: row.skill_id, name: row.skill_name, color: row.skill_color },
    totalMinutes: Number(row.total_minutes),
    sessionCount: Number(row.session_count),
  };
}

export function createSupabaseHeatmapAdapter(supabase: HeatmapClient): HeatmapContract {
  return {
    async listActivity(query) {
      let request = supabase
        .from("heatmap_daily_skill_activity")
        .select()
        .gte("practice_date", query.startDate)
        .lte("practice_date", query.endDate);
      if (query.skillId) request = request.eq("skill_id", query.skillId);

      const { data, error } = await request;
      if (error || !data) return unavailable;

      const values: DailySkillActivity[] = [];
      for (const row of data) {
        const value = activity(row);
        if (!value) return unavailable;
        values.push(value);
      }
      return { ok: true, value: values };
    },
  };
}
