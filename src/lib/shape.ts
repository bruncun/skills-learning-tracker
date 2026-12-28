import type { Session, Skill } from "./data";
import type { Streak } from "./streaks";

// What was on screen last time, so the placeholder has the same shape. Kept in a
// cookie, because the server draws the placeholder.
export const SHAPE_COOKIE = "skilltrack-shape";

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
  /** The skill page seen last. */
  opened: { goal: Skill["goal_type"]; sessions: number; notes: boolean };
};
export const FIRST_VISIT: Shape = {
  name: "",
  headline: "You've already practiced today.",
  skills: 2,
  sessions: 4,
  todays: 0,
  streaks: [],
  streak: { current: 1, longest: 1, status: "active" },
  opened: { goal: "weekly", sessions: 4, notes: true },
};

export function parseShape(text = "{}"): Shape {
  try {
    const shape: Shape = { ...FIRST_VISIT, ...JSON.parse(text) };
    // a cookie can say anything, and these decide how much the server draws
    return {
      ...shape,
      skills: Math.min(shape.skills, 60),
      sessions: Math.min(shape.sessions, 7),
      todays: Math.min(shape.todays, 20),
      opened: { ...shape.opened, sessions: Math.min(shape.opened.sessions, 11) },
    };
  } catch {
    return FIRST_VISIT;
  }
}

export function rememberShape(shape: Partial<Shape>) {
  const known = document.cookie.split("; ").find((cookie) => cookie.startsWith(`${SHAPE_COOKIE}=`));
  const last = parseShape(known && decodeURIComponent(known.slice(SHAPE_COOKIE.length + 1)));
  write(JSON.stringify({ ...last, ...shape }), 31_536_000);
}
export const forgetShape = () => write("", 0);

export const openedShape = (skill: Skill, own: Session[]): Partial<Shape> => ({
  opened: { goal: skill.goal_type, sessions: own.length, notes: own.slice(0, 10).some((s) => s.notes) },
});

function write(text: string, maxAge: number) {
  document.cookie = `${SHAPE_COOKIE}=${encodeURIComponent(text)};path=/;max-age=${maxAge};samesite=lax`;
}
