import { describe, expect, it } from "vitest";
import { type Card, cardsFor } from "./cards";
import type { Data, Session, Skill } from "./data";
import { addDays } from "./dates";
import { toCsv, toJson } from "./export";

const today = "2026-03-19"; // a Thursday
const skill = (id: string): Skill => ({ id, name: id, color: "#059669", goal_type: null, goal_hours: null, created_at: "2026-01-01" });
const session = (skill_id: string, practiced_on: string, duration_minutes: number, notes: string | null = null): Session => ({
  id: `${skill_id} ${practiced_on}`,
  skill_id,
  practiced_on,
  duration_minutes,
  notes,
  created_at: "2026-01-01",
});
const card = (data: Data, id: string) => cardsFor(data, today).find((c) => c.id === id) as Card;

describe("cardsFor", () => {
  it("adds up a week from Monday to Sunday", () => {
    const data = { skills: [skill("Piano")], sessions: [session("Piano", today, 45), session("Piano", "2026-03-16", 30), session("Piano", "2026-03-15", 20)] };
    expect(card(data, "week-2026-03-16")).toMatchObject({ name: "This week", dates: "Mar 16 – Mar 22", big: "1h 15m", caption: "practiced on 2 days" });
    expect(card(data, "week-2026-03-09")).toMatchObject({ name: "Last week", big: "20m", caption: "practiced on 1 day" });
  });

  it("groups the smaller skills, so the times still add up", () => {
    const skills = ["a", "b", "c", "d"].map(skill);
    const sessions = skills.map(({ id }, i) => session(id, today, (i + 1) * 10));
    expect(card({ skills, sessions }, "month-2026-03").details).toEqual([
      { label: "d", value: "40m", color: "#059669" },
      { label: "c", value: "30m", color: "#059669" },
      { label: "2 more skills", value: "30m" },
    ]);
  });

  it("keeps a streak going until today is over, and offers a longer one from before", () => {
    const run = (end: string, length: number) => Array.from({ length }, (_, i) => session("Piano", addDays(end, -i), 30));
    const data = { skills: [skill("Piano")], sessions: [...run("2026-03-18", 3), ...run("2026-02-10", 5)] };
    expect(card(data, "streak-current")).toMatchObject({ big: "3", dates: "Since Mar 16" });
    expect(card(data, "streak-best")).toMatchObject({ big: "5", dates: "Feb 6 – Feb 10" });
    expect(cardsFor({ ...data, sessions: run(today, 5) }, today).some((c) => c.id === "streak-best")).toBe(false);
  });

  it("says when a streak has passed 30 or 100 days", () => {
    const title = (length: number) =>
      card({ skills: [skill("Piano")], sessions: Array.from({ length }, (_, i) => session("Piano", addDays(today, -i), 30)) }, "streak-current").title;
    expect([29, 30, 99, 130].map(title)).toEqual(["My streak", "30-day streak reached", "30-day streak reached", "100-day streak reached"]);
  });

  it("dates a milestone to the day it was reached, and stops counting there", () => {
    const data = { skills: [skill("Piano")], sessions: [session("Piano", today, 60), session("Piano", "2026-03-10", 400), session("Piano", "2026-03-01", 240)] };
    expect(card(data, "milestone-Piano")).toMatchObject({ big: "10h", dates: "Mar 10, 2026", details: [{ value: "2" }, { value: "2" }, { value: "5h 20m" }] });
  });

  it("always has a card for someone with any practice, and none without", () => {
    const data = { skills: [skill("Piano")], sessions: [session("Piano", "2025-06-01", 15)] };
    expect(cardsFor(data, today).map((c) => c.name)).toEqual(["June 2025"]);
    expect(cardsFor({ ...data, sessions: [] }, today)).toEqual([]);
  });
});

describe("exporting", () => {
  const data = { skills: [skill("Piano, jazz")], sessions: [session("Piano, jazz", today, 45, 'Played "So What"\ntwice'), session("Piano, jazz", "2026-03-18", 30)] };

  it("quotes commas, quotes and line breaks in the CSV", () => {
    expect(toCsv(data)).toBe('\uFEFFDate,Skill,Minutes,Notes\r\n2026-03-19,"Piano, jazz",45,"Played ""So What""\ntwice"\r\n2026-03-18,"Piano, jazz",30,\r\n');
  });

  it("puts everything in the JSON", () => {
    const { skills, sessions } = JSON.parse(toJson({ ...data, skills: [{ ...data.skills[0], goal_type: "weekly", goal_hours: 5 }] }));
    expect(skills[0]).toMatchObject({ name: "Piano, jazz", goal: { type: "weekly", targetHours: 5 } });
    expect(sessions[0]).toMatchObject({ skillId: "Piano, jazz", date: today, durationMinutes: 45, notes: 'Played "So What"\ntwice' });
  });
});
