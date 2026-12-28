import type { Session, Skill } from "@/lib/data";
import type { Suggestion } from "@/lib/suggest";
import type { Coach } from "@/lib/use-coach";
import type { Streak } from "@/lib/streaks";
import type { ActiveTimer } from "./timer";
import type { Tab } from "@/lib/tab";

/** What both the phone and desktop dashboards receive. */
export type ViewProps = {
  name: string;
  /** Exploring sample data without an account. */
  guest?: boolean;
  skills: Skill[];
  sessions: Session[];
  today: string;
  headline: string;
  /** The open tab on a phone. */
  tab: Tab;
  onTab: (tab: Tab) => void;
  /** Over all skills. */
  streak: Streak;
  /** Null when every skill was practiced today. */
  suggestion: Suggestion | null;
  coach: Coach;
  timer?: ActiveTimer;
  onAddSkill: () => void;
  onEditSkill: (skill: Skill) => void;
  /** Hours a week. */
  onSetGoal: (skill: Skill, hours: number) => void;
  onLog: (skillId?: string) => void;
  /** Null goes back to the dashboard. */
  onOpenSkill: (skillId: string | null) => void;
  /** Without a skill, asks which one. */
  onStartTimer: (skillId?: string) => void;
  onOpenSession: (session: Session) => void;
  /** Undefined until there is practice to put on a card. */
  onShare?: () => void;
  /** Contrast, text size, motion and shortcuts. */
  onDisplay: () => void;
  onExport: () => void;
  onSignOut: () => void;
};
