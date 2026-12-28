import type { Tab } from "@/lib/before-paint";
import type { Session, Skill } from "@/lib/data";
import type { Streak } from "@/lib/streaks";
import type { ActiveTimer } from "./timer";

/** What both the phone and desktop dashboards receive. */
export type ViewProps = {
  name: string;
  /** Exploring sample data without an account. */
  guest?: boolean;
  skills: Skill[];
  sessions: Session[];
  today: string;
  headline: React.ReactNode;
  /** The phone tab the server drew. */
  tab?: Tab;
  /** Over all skills. */
  streak: Streak;
  timer?: ActiveTimer;
  onAddSkill: () => void;
  onEditSkill: (skill: Skill) => void;
  onLog: (skillId?: string) => void;
  /** Null goes back to the dashboard. */
  onOpenSkill: (skillId: string | null) => void;
  /** Without a skill, asks which one. */
  onStartTimer: (skillId?: string) => void;
  onOpenSession: (session: Session) => void;
  onSignOut: () => void;
};
