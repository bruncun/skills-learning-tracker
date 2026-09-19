import { describe, expect, it } from "vitest";
import { createFixtureSkillsAdapter } from "./fixture-adapter";
import { formatGoal, skillInputSchema } from "./domain";

describe("skills domain", () => {
  it("validates names and goal range", () => {
    expect(skillInputSchema.safeParse({ name: " ", color: "#059669", goal: null }).success).toBe(
      false,
    );
    expect(
      skillInputSchema.safeParse({ name: "x".repeat(81), color: "#059669", goal: null }).success,
    ).toBe(false);
    expect(
      skillInputSchema.safeParse({
        name: "Spanish",
        color: "#059669",
        goal: { type: "weekly", targetHours: 0.1 },
      }).success,
    ).toBe(false);
    expect(
      skillInputSchema.safeParse({
        name: "Spanish",
        color: "#059669",
        goal: { type: "weekly", targetHours: 169 },
      }).success,
    ).toBe(false);
    expect(formatGoal({ type: "weekly", targetHours: 5 })).toBe("5h each week");
  });

  it("supports CRUD and rejects a duplicate name", async () => {
    const adapter = createFixtureSkillsAdapter();
    const initial = await adapter.list();
    expect(initial.ok && initial.value).toHaveLength(6);
    const create = await adapter.create({ name: "Drawing", color: "#0EA5E9", goal: null });
    expect(create.ok).toBe(true);
    const duplicate = await adapter.create({ name: " drawing ", color: "#0EA5E9", goal: null });
    expect(duplicate).toMatchObject({
      ok: false,
      message: "A skill with this name already exists.",
      fieldErrors: { name: "A skill with this name already exists." },
    });
    expect(
      await adapter.create({ name: "x".repeat(81), color: "#0EA5E9", goal: null }),
    ).toMatchObject({ ok: false });
    if (create.ok) {
      expect(
        (
          await adapter.update(create.value.id, {
            name: "Drawing",
            color: "#EAB308",
            goal: { type: "total", targetHours: 20 },
          })
        ).ok,
      ).toBe(true);
      expect((await adapter.remove(create.value.id)).ok).toBe(true);
    }
  });

  it("calculates a current streak from the injected fixture clock", async () => {
    const adapter = createFixtureSkillsAdapter({ now: () => new Date("2026-03-19T12:00:00Z") });
    const result = await adapter.list();

    expect(result).toMatchObject({ ok: true });
    if (result.ok)
      expect(result.value.find((skill) => skill.id === "skill-1")?.summary.currentStreak).toBe(8);
  });

  it("returns configured failures", async () => {
    expect(await createFixtureSkillsAdapter({ failList: true }).list()).toMatchObject({
      ok: false,
    });
    expect(
      await createFixtureSkillsAdapter({ failMutations: true }).create({
        name: "Drawing",
        color: "#0EA5E9",
        goal: null,
      }),
    ).toMatchObject({ ok: false });
  });
});
