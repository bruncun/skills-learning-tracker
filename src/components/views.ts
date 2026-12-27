import type { Session, Skill } from "@/lib/data";
import type { ActiveTimer } from "./timer";

/** What both the phone and desktop dashboards receive. */
export type ViewProps = {
  name: string;
  /** Exploring sample data without an account. */
  guest?: boolean;
  skills: Skill[];
  sessions: Session[];
  today: string;
  weekStart: string;
  headline: string;
  timer?: ActiveTimer;
  onAddSkill: () => void;
  onEditSkill: (skill: Skill) => void;
  onLog: (skillId?: string) => void;
  /** Null goes back to the dashboard. */
  onOpenSkill: (skillId: string | null) => void;
  onStartTimer: (skillId: string) => void;
  onOpenSession: (session: Session) => void;
  onSignOut: () => void;
};
