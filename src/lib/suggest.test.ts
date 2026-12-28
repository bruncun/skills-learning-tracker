import { describe, expect, it } from "vitest";
import type { Session, Skill } from "./data";
import { addDays } from "./dates";
import { suggestNext } from "./suggest";

const today = "2026-03-19"; // a Thursday
const skill = (id: string, weekly: number | null = null): Skill => ({ id, name: id, color: "#059669", goal_type: weekly ? "weekly" : null, goal_hours: weekly, created_at: "" });
const on = (skill_id: string, daysAgo: number, duration_minutes = 30): Session => ({ id: `${skill_id}-${daysAgo}`, skill_id, duration_minutes, practiced_on: addDays(today, -daysAgo), notes: null, created_at: "" });

describe("suggestNext", () => {
  const next = (skills: Skill[], sessions: Session[]) => {
    const found = suggestNext(skills, sessions, today);
    return found && [found.skill.id, found.reason];
  };
  const streak = [on("streak", 1), on("streak", 2)];
  const behind = on("behind", 2);
  const rusty = on("rusty", 12);

  it("saves a streak first, then a weekly goal, then what has waited longest", () => {
    const skills = [skill("fresh"), skill("rusty"), skill("behind", 5), skill("streak"), skill("new")];
    const sessions = [on("fresh", 2), rusty, behind, ...streak];
    expect(next(skills, sessions)).toEqual(["streak", "Keep your 2-day streak"]);
    expect(next(skills.filter((s) => s.id !== "streak"), sessions)).toEqual(["behind", "4h 30m to go this week"]);
    expect(next([skill("fresh"), skill("rusty"), skill("new")], sessions)).toEqual(["rusty", "Last practiced 12 days ago"]);
    expect(next([skill("fresh"), skill("new")], sessions)).toEqual(["new", "Nothing logged yet"]);
    expect(next([skill("fresh")], sessions)).toEqual(["fresh", "Last practiced 2 days ago"]);
  });
  it("picks the longest streak at risk", () => {
    expect(next([skill("streak"), skill("long")], [...streak, on("long", 1), on("long", 2), on("long", 3)])?.[0]).toBe("long");
  });
  it("leaves out what was practiced today", () => {
    expect(next([skill("a"), skill("b")], [on("a", 0), on("a", 1), rusty])?.[0]).toBe("b");
    expect(next([skill("a")], [on("a", 0)])).toBeNull();
    expect(next([], [])).toBeNull();
  });
  it("rounds what is left of a goal with a fraction", () => {
    expect(next([skill("a", 1.1)], [on("a", 1, 5)])).toEqual(["a", "1h 1m to go this week"]);
  });
});
