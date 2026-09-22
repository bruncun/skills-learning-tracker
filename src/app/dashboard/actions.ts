"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createSupabaseSkillsAdapter } from "@/features/skills/supabase-adapter";
import { createSupabaseSessionsAdapter } from "@/features/sessions/supabase-adapter";
import { createSupabaseStreaksAdapter } from "@/features/streaks/supabase-adapter";
import { createSupabaseHeatmapAdapter } from "@/features/heatmap/supabase-adapter";
import type {
  CreateSkillInput,
  OperationResult,
  SkillWithSummary,
  UpdateSkillInput,
} from "@/features/skills/domain";
import type { Session, SessionInput, SessionOperationResult } from "@/features/sessions/domain";
import type { DashboardStreakSummary } from "@/features/streaks/domain";
import type {
  HeatmapContract,
  HeatmapQuery,
  HeatmapResult,
  DailySkillActivity,
} from "@/features/heatmap/domain";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function getDashboardContext() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/sign-in");
  return { supabase, userId: data.user.id };
}

async function getSkillsAdapter() {
  const { supabase, userId } = await getDashboardContext();
  return createSupabaseSkillsAdapter(supabase, userId);
}

async function getSessionsAdapter() {
  const { supabase, userId } = await getDashboardContext();
  return createSupabaseSessionsAdapter(supabase, userId);
}

export async function listSkills(
  skillIds?: string[],
): Promise<OperationResult<SkillWithSummary[]>> {
  return (await getSkillsAdapter()).list(skillIds);
}

export async function createSkill(
  input: CreateSkillInput,
): Promise<OperationResult<SkillWithSummary>> {
  const result = await (await getSkillsAdapter()).create(input);
  if (result.ok) revalidatePath("/dashboard");
  return result;
}

export async function updateSkill(
  id: string,
  input: UpdateSkillInput,
): Promise<OperationResult<SkillWithSummary>> {
  const result = await (await getSkillsAdapter()).update(id, input);
  if (result.ok) revalidatePath("/dashboard");
  return result;
}

export async function removeSkill(id: string): Promise<OperationResult<void>> {
  const result = await (await getSkillsAdapter()).remove(id);
  if (result.ok) revalidatePath("/dashboard");
  return result;
}

export async function listSessions(): Promise<SessionOperationResult<Session[]>> {
  return (await getSessionsAdapter()).list();
}

export async function getDashboardStreakSummary(): Promise<
  OperationResult<DashboardStreakSummary>
> {
  const { supabase } = await getDashboardContext();
  return createSupabaseStreaksAdapter(supabase).getDashboardSummary();
}

export async function listHeatmapActivity(
  query: HeatmapQuery,
): Promise<HeatmapResult<DailySkillActivity[]>> {
  const { supabase } = await getDashboardContext();
  return createSupabaseHeatmapAdapter(supabase).listActivity(query);
}

export type DashboardHeatmapContract = Pick<HeatmapContract, "listActivity">;

export async function createSession(input: SessionInput): Promise<SessionOperationResult<Session>> {
  const result = await (await getSessionsAdapter()).create(input);
  if (result.ok) revalidatePath("/dashboard");
  return result;
}

export async function updateSession(
  id: string,
  input: SessionInput,
): Promise<SessionOperationResult<Session>> {
  const result = await (await getSessionsAdapter()).update(id, input);
  if (result.ok) revalidatePath("/dashboard");
  return result;
}

export async function removeSession(id: string): Promise<SessionOperationResult<void>> {
  const result = await (await getSessionsAdapter()).remove(id);
  if (result.ok) revalidatePath("/dashboard");
  return result;
}

export async function signOut() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut({ scope: "local" });
  } finally {
    redirect("/sign-in");
  }
}
