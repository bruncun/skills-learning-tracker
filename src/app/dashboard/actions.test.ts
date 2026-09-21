import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  createSupabaseSkillsAdapter: vi.fn(),
  getUser: vi.fn(),
  list: vi.fn(),
  revalidatePath: vi.fn(),
  remove: vi.fn(),
  redirect: vi.fn(() => {
    throw new Error("redirected");
  }),
  signOut: vi.fn(),
  update: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mocks.getUser, signOut: mocks.signOut },
  })),
}));
vi.mock("@/features/skills/supabase-adapter", () => ({
  createSupabaseSkillsAdapter: mocks.createSupabaseSkillsAdapter.mockImplementation(() => ({
    list: mocks.list,
    create: mocks.create,
    update: mocks.update,
    remove: mocks.remove,
  })),
}));

import { createSkill, listSkills, removeSkill, signOut, updateSkill } from "./actions";

describe("signOut", () => {
  beforeEach(() => {
    mocks.redirect.mockClear();
    mocks.revalidatePath.mockClear();
    mocks.getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    mocks.signOut.mockReset();
    mocks.createSupabaseSkillsAdapter.mockClear();
    mocks.list.mockReset();
    mocks.create.mockReset();
    mocks.update.mockReset();
    mocks.remove.mockReset();
  });

  it("ends the Supabase session and redirects to sign-in", async () => {
    mocks.signOut.mockResolvedValue({ error: null });

    await expect(signOut()).rejects.toThrow("redirected");

    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("returns to sign-in if the provider sign-out call fails", async () => {
    mocks.signOut.mockRejectedValue(new Error("Provider unavailable"));

    await expect(signOut()).rejects.toThrow("redirected");

    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("uses the verified identity, returns typed skill results, and revalidates successful mutations", async () => {
    const input = { name: "Spanish", color: "#059669", goal: null } as const;
    mocks.list.mockResolvedValue({ ok: true, value: [] });
    mocks.create.mockResolvedValue({ ok: true, value: { id: "skill-1" } });
    mocks.update.mockResolvedValue({ ok: false, message: "Try again." });
    mocks.remove.mockResolvedValue({ ok: true, value: undefined });

    await expect(listSkills()).resolves.toEqual({ ok: true, value: [] });
    await expect(createSkill(input)).resolves.toMatchObject({ ok: true });
    await expect(updateSkill("skill-1", input)).resolves.toEqual({
      ok: false,
      message: "Try again.",
    });
    await expect(removeSkill("skill-1")).resolves.toEqual({ ok: true, value: undefined });

    expect(mocks.create).toHaveBeenCalledWith(input);
    expect(mocks.update).toHaveBeenCalledWith("skill-1", input);
    expect(mocks.remove).toHaveBeenCalledWith("skill-1");
    expect(mocks.revalidatePath).toHaveBeenCalledTimes(2);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard");
    expect(mocks.createSupabaseSkillsAdapter).toHaveBeenCalledWith(expect.anything(), "user-1");
  });

  it("redirects skill actions when there is no verified user", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(listSkills()).rejects.toThrow("redirected");
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("redirects skill actions when identity verification returns an error", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: new Error("Expired session") });

    await expect(createSkill({ name: "Spanish", color: "#059669", goal: null })).rejects.toThrow(
      "redirected",
    );

    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("returns recoverable adapter failures without revalidation", async () => {
    mocks.create.mockResolvedValue({ ok: false, message: "Skills are unavailable. Try again." });

    await expect(createSkill({ name: "Spanish", color: "#059669", goal: null })).resolves.toEqual({
      ok: false,
      message: "Skills are unavailable. Try again.",
    });

    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
