import { readCookie, setCookie, SHAPE_COOKIE, YEAR } from "./cookies";
import type { Session, Skill } from "./data";
import type { Streak } from "./streaks";

// What was on screen last time, so the placeholder has the same shape. Kept in a
// cookie, because the server draws the placeholder.

export type Shape = {
  name: string;
  headline: string;
  skills: number;
  sessions: number;
  /** sessions logged today, which the phone's history tab lists */
  todays: number;
  /** which skills show a streak line, in order */
  streaks: boolean[];
  /** the overall streak */
  streak: Streak;
  /** whether there was a skill to suggest */
  suggestion: boolean;
  /** which parts the coach had something to say in */
  coach: { week: boolean; nudge: boolean };
  /** The skill page seen last. */
  opened: { goal: Skill["goal_type"]; sessions: number; notes: boolean; pattern: boolean };
};
export const FIRST_VISIT: Shape = {
  name: "",
  headline: "You've already practiced today.",
  skills: 2,
  sessions: 4,
  todays: 0,
  streaks: [],
  streak: { current: 1, longest: 1, status: "active" },
  suggestion: true,
  coach: { week: true, nudge: false },
  opened: { goal: "weekly", sessions: 4, notes: true, pattern: false },
};

export function parseShape(text = "{}"): Shape {
  try {
    const shape: Shape = { ...FIRST_VISIT, ...JSON.parse(text) };
    // a cookie can say anything, and these decide how much the server draws
    return {
      ...shape,
      skills: Math.min(shape.skills, 60),
      sessions: Math.min(shape.sessions, 13),
      todays: Math.min(shape.todays, 20),
      coach: { ...shape.coach },
      opened: { ...shape.opened, sessions: Math.min(shape.opened.sessions, 11) },
    };
  } catch {
    return FIRST_VISIT;
  }
}

export const rememberShape = (shape: Partial<Shape>) =>
  setCookie(SHAPE_COOKIE, JSON.stringify({ ...parseShape(readCookie(SHAPE_COOKIE)), ...shape }), YEAR);
export const forgetShape = () => setCookie(SHAPE_COOKIE, "", 0);

export const openedShape = (skill: Skill, own: Session[], pattern: boolean): Partial<Shape> => ({
  opened: { goal: skill.goal_type, sessions: own.length, notes: own.slice(0, 10).some((s) => s.notes), pattern },
});
