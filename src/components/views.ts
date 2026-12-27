import type { Session, Skill } from "@/lib/data";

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
  onAddSkill: () => void;
  onEditSkill: (skill: Skill) => void;
  onLog: (skillId?: string) => void;
  onOpenSession: (session: Session) => void;
  onSignOut: () => void;
};
