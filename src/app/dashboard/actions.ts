"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createSupabaseSkillsAdapter } from "@/features/skills/supabase-adapter";
import type {
  CreateSkillInput,
  OperationResult,
  SkillWithSummary,
  UpdateSkillInput,
} from "@/features/skills/domain";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function getSkillsAdapter() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/sign-in");
  return createSupabaseSkillsAdapter(supabase, data.user.id);
}

export async function listSkills(): Promise<OperationResult<SkillWithSummary[]>> {
  return (await getSkillsAdapter()).list();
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

export async function signOut() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut({ scope: "local" });
  } finally {
    redirect("/sign-in");
  }
}
