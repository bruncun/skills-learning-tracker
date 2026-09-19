import { describe, expect, it } from "vitest";
import { createFixtureSkillsAdapter } from "./fixture-adapter";
import { formatGoal, validateSkillInput } from "./domain";

describe("skills domain", () => {
  it("validates names and goal range", () => {
    expect(validateSkillInput({ name: " ", color: "#059669", goal: null }).name).toBeTruthy();
    expect(
      validateSkillInput({ name: "x".repeat(81), color: "#059669", goal: null }).name,
    ).toBeTruthy();
    expect(
      validateSkillInput({
        name: "Spanish",
        color: "#059669",
        goal: { type: "weekly", targetHours: 0.1 },
      }).goal,
    ).toBeTruthy();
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
