"use client";

import { CircleCheck, Flame, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { type Session, type SessionInput, type Skill, type Tracker } from "@/lib/data";
import { addDays, toDay, weekday } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { releaseHeight } from "@/lib/keep-place";
import { streakFor } from "@/lib/streaks";
import { useMedia } from "@/lib/use-media";
import { AccountMenu } from "./account-menu";
import { DesktopDashboard } from "./desktop-dashboard";
import { MobileDashboard } from "./mobile-dashboard";
import { DashboardSkeleton, forgetShape, rememberShape } from "./skeleton";
import { Logo } from "./ui";
import type { ViewProps } from "./views";

// Fetched after the dashboard is on screen, so they are ready before anyone opens one.
const loadSessionDialog = () => import("./session-dialog").then((m) => m.SessionDialog);
const loadSkillDialog = () => import("./skill-dialog").then((m) => m.SkillDialog);
const SessionDialog = dynamic(loadSessionDialog);
const SkillDialog = dynamic(loadSkillDialog);

type Open =
  | { kind: "skill"; skill?: Skill }
  | { kind: "session"; session?: Session; skillId?: string }
  | null;

export function Dashboard({
  name,
  tracker,
  guest,
  onSignOut,
}: {
  name: string;
  tracker: Tracker;
  guest?: boolean;
  onSignOut: () => void;
}) {
  const { skills, sessions } = tracker;
  const phone = useMedia("(max-width: 767px)");
  const [open, setOpen] = useState<Open>(null);
  const [toast, setToast] = useState("");
  const today = toDay(new Date());
  const weekStart = addDays(today, -((weekday(today) + 6) % 7)); // Monday
  const overall = streakFor(sessions.map((s) => s.practiced_on), today);
  const close = () => setOpen(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function saveSession(input: SessionInput, id?: string) {
    if (await tracker.saveSession(input, id)) {
      const skill = skills.find((s) => s.id === input.skill_id)?.name;
      setToast(id ? "Session updated" : `Nice work! ${formatDuration(input.duration_minutes)} of ${skill} logged.`);
    }
  }

  const headline = sessions.length === 0
    ? "Your first session starts your streak."
    : overall.status === "active"
      ? "You've practiced today. Keep it going."
      : overall.status === "at-risk"
        ? "Practice today to keep your streak alive."
        : "A fresh streak starts with one session.";

  useEffect(() => {
    if (tracker.status !== "ready" || guest) return;
    rememberShape({
      name,
      headline,
      streak: streakFor(sessions.map((s) => s.practiced_on), today),
      skills: skills.length,
      sessions: sessions.length,
      todays: sessions.filter((s) => s.practiced_on === today).length,
      streaks: skills.map((skill) => streakFor(sessions.filter((s) => s.skill_id === skill.id).map((s) => s.practiced_on), today).current > 0),
    });
  }, [tracker.status, guest, name, headline, skills, sessions, today]);

  useEffect(() => {
    if (tracker.status === "loading") return;
    releaseHeight();
    void loadSessionDialog();
    void loadSkillDialog();
  }, [tracker.status]);

  if (tracker.status === "loading") return <DashboardSkeleton />;

  if (tracker.status === "failed") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p role="alert">Couldn&apos;t load your data. Check your connection and try again.</p>
        <button type="button" className="btn btn-quiet" onClick={tracker.reload}>Try again</button>
      </main>
    );
  }

  const view: ViewProps = {
    name,
    guest,
    skills,
    sessions,
    today,
    weekStart,
    headline,
    onSignOut: () => {
      if (!guest) forgetShape();
      onSignOut();
    },
    onAddSkill: () => setOpen({ kind: "skill" }),
    onEditSkill: (skill) => setOpen({ kind: "skill", skill }),
    onLog: (skillId) => setOpen({ kind: "session", skillId }),
    onOpenSession: (session) => setOpen({ kind: "session", session }),
  };

  return (
    <>
      <p role="alert" className="fixed inset-x-4 top-20 z-40 mx-auto max-w-md rounded-xl border border-error bg-surface px-4 py-3 text-sm text-error empty:hidden">
        {tracker.error}
      </p>

      {skills.length === 0 ? (
        <main className="fade mx-auto flex w-full max-w-content flex-1 flex-col gap-6 px-4 py-4 sm:px-8">
          <header className="flex items-center justify-between">
            <Logo />
            <AccountMenu name={name} guest={guest} onSignOut={view.onSignOut} />
          </header>
          <section className="my-auto flex flex-col items-center gap-4 py-12 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-accent-subtle text-accent">
              <Flame className="size-8" aria-hidden />
            </span>
            <h1 className="text-2xl font-bold">What are you learning, {name.split(" ")[0]}?</h1>
            <p className="max-w-sm text-text-secondary">Add your first skill to start tracking. Each session you log builds your streak and fills your calendar.</p>
            <button type="button" className="btn btn-primary" onClick={view.onAddSkill}>
              <Plus className="size-4" strokeWidth={3} aria-hidden /> Add your first skill
            </button>
          </section>
        </main>
      ) : phone ? (
        <MobileDashboard {...view} />
      ) : (
        <DesktopDashboard {...view} />
      )}

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 md:bottom-6 flex justify-center px-4">
        {toast && (
          <p className="card pop flex items-center gap-2 px-4 py-3 text-sm font-semibold">
            <CircleCheck className="size-5 text-success" aria-hidden /> {toast}
          </p>
        )}
      </div>

      {open?.kind === "skill" && (
        <SkillDialog
          skill={open.skill}
          onClose={close}
          onSave={(input) => tracker.saveSkill(input, open.skill?.id)}
          onDelete={open.skill && (() => tracker.deleteSkill(open.skill!.id))}
        />
      )}
      {open?.kind === "session" && (
        <SessionDialog
          skills={skills}
          session={open.session}
          defaultSkillId={open.skillId ?? sessions[0]?.skill_id}
          onClose={close}
          onSave={(input) => saveSession(input, open.session?.id)}
          onDelete={open.session && (() => tracker.deleteSession(open.session!.id))}
        />
      )}
    </>
  );
}
