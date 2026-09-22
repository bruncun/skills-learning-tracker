import { describe, expect, it } from "vitest";
import { createFixtureSkillsAdapter } from "./fixture-adapter";
import { formatGoal, goalProgress, skillInputSchema } from "./domain";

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

  it("calculates Monday-based weekly hours and goal progress", async () => {
    const adapter = createFixtureSkillsAdapter({
      now: () => new Date("2026-03-19T12:00:00Z"),
      initialSkills: [
        {
          id: "skill-1",
          name: "Spanish",
          color: "#059669",
          goal: { type: "weekly", targetHours: 2 },
          createdAt: "2026-01-01T00:00:00Z",
        },
      ],
      initialSessions: [
        { skillId: "skill-1", durationMinutes: 60, date: "2026-03-16" },
        { skillId: "skill-1", durationMinutes: 90, date: "2026-03-19" },
        { skillId: "skill-1", durationMinutes: 60, date: "2026-03-15" },
      ],
    });
    const result = await adapter.list();
    if (!result.ok) throw new Error("Expected fixture data");
    expect(result.value[0].summary.weekHours).toBe(2.5);
    expect(goalProgress(result.value[0].summary, result.value[0].goal)).toEqual({
      copy: "2.5h of 2h this week",
      value: 1.25,
    });
  });

  it("formats total and no-goal progress states", () => {
    const summary = {
      totalHours: 12,
      weekHours: 3,
      sessionCount: 4,
      currentStreak: 1,
      longestStreak: 2,
      streakStatus: "active" as const,
    };
    expect(goalProgress(summary, { type: "total", targetHours: 10 })).toEqual({
      copy: "120% of 10h",
      value: 1.2,
    });
    expect(goalProgress(summary, null)).toEqual({ copy: "No goal set", value: null });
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
