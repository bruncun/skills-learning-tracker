"use client";

import { CloudOff, Flame, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { type Session, type SessionInput, type Skill, type Tracker } from "@/lib/data";
import { type Cheer, cheerFor } from "@/lib/cheer";
import type { Coaching } from "@/lib/coach";
import { firstName } from "@/lib/format";
import { releaseHeight } from "@/lib/before-paint";
import { useShortcuts } from "@/lib/shortcuts";
import { useOpenSkill } from "@/lib/skill-url";
import { formatDuration } from "@/lib/duration";
import { streakFor } from "@/lib/streaks";
import { pauseTimer, setTimer, startTimer, type Timer, timerMinutes, useTimer } from "@/lib/timer";
import { openedShape, rememberShape } from "@/lib/shape";
import { ofSkill, onDay } from "@/lib/stats";
import { saveTab } from "@/lib/tab";
import { suggestNext } from "@/lib/suggest";
import { useCoach } from "@/lib/use-coach";
import { useMedia, useToday } from "@/lib/use-media";
import type { Visitor } from "@/lib/visitor";
import { AccountMenu } from "./account-menu";
import { Announcer } from "./announcer";
import { DesktopDashboard } from "./desktop-dashboard";
import { MobileDashboard } from "./mobile-dashboard";
import { CheerToast, stayFor, useArriving } from "./motion";
import { StartTimerDialog } from "./new-session";
import { DisplayDialog } from "./display-dialog";
import { ExportDialog } from "./export-dialog";
import { Problem } from "./problem";
import { SessionDialog } from "./session-dialog";
import { ShareDialog } from "./share-dialog";
import { DashboardSkeleton } from "./skeleton";
import { SkillDialog } from "./skill-dialog";
import { SkillPage } from "./skill-page";
import { PageTitle, TimerDialog, TimerTitle } from "./timer";
import { Logo, Main } from "./parts";
import type { ViewProps } from "./views";

type Open =
  | { kind: "skill"; skill?: Skill }
  | { kind: "session"; session?: Session; skillId?: string; timed?: { minutes: number; day: string } }
  | { kind: "timer" }
  | { kind: "start" }
  | { kind: "share" }
  | { kind: "display" }
  | { kind: "export" }
  | null;

export function Dashboard({
  name,
  tracker,
  coaching = null,
  guest,
  visitor,
  onSignOut,
}: {
  name: string;
  tracker: Tracker;
  /** What AI wrote earlier about the practice that came with the page. */
  coaching?: Coaching | null;
  guest?: boolean;
  visitor: Visitor;
  onSignOut: () => void;
}) {
  const { skills, sessions } = tracker;
  const phone = useMedia("(max-width: 767px)", visitor.phone);
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const [tab, setTab] = useState(visitor.tab); // here, so it survives a look at a skill page
  const [toast, setToast] = useState<(Cheer & { id: string }) | null>(null);
  const arriving = useArriving(tracker.status !== "loading");
  const [openSkillId, openSkill] = useOpenSkill();
  const opened = skills.find((s) => s.id === openSkillId);
  const storedTimer = useTimer();
  const timer = tracker.finishing.some((t) => JSON.stringify(t) === JSON.stringify(storedTimer)) ? null : storedTimer;
  const timedSkill = skills.find((s) => s.id === timer?.skillId);
  const today = useToday(visitor.today);
  const streak = useMemo(() => streakFor(sessions, today), [sessions, today]);
  const suggestion = useMemo(() => suggestNext(skills, sessions, today), [skills, sessions, today]);
  const coach = useCoach(tracker, today, { ready: tracker.status === "ready", guest, first: coaching });
  const says = { week: coach.week !== "", nudge: coach.nudge !== "" };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), stayFor(toast));
    return () => clearTimeout(timer);
  }, [toast]);

  function saveSession(input: SessionInput, id?: string, finished?: Timer) {
    const cheer: Cheer = id ? { title: "Session updated" } : cheerFor(input, skills, sessions, today, coach.milestones[input.skill_id]);
    setToast({ ...cheer, id: crypto.randomUUID() }); // a new id plays it again
    tracker.saveSession(input, id, finished);
  }

  function begin(skillId = skills.length === 1 ? skills[0].id : undefined) {
    if (timer && timedSkill) return setOpen({ kind: "timer" }); // one at a time: finish or discard this one first
    if (!skillId) return setOpen({ kind: "start" });
    setTimer(startTimer(skillId));
    close();
  }

  function finish() {
    if (!timer) return;
    setTimer(pauseTimer(timer));
    setOpen({ kind: "session", skillId: timer.skillId, timed: { minutes: timerMinutes(timer), day: timer.day } });
  }

  // each fits on one line on a phone, so logging a session doesn't move what's below
  const headline = sessions.length === 0
    ? "Log a session to start a streak."
    : streak.status === "active"
      ? "You've already practiced today."
      : streak.status === "at-risk"
        ? "Practice today to keep your streak."
        : "Log a session to start a new streak.";

  useEffect(() => {
    if (tracker.status !== "ready" || guest) return;
    rememberShape({
      name,
      headline,
      streak,
      suggestion: suggestion !== null,
      coach: { week: says.week, nudge: says.nudge },
      skills: skills.length,
      sessions: sessions.length,
      todays: onDay(sessions, today).length,
      streaks: skills.slice(0, 20).map((skill) => streakFor(ofSkill(sessions, skill.id), today).current > 0),
    });
  }, [tracker.status, guest, name, headline, streak, suggestion, skills, sessions, today, says.week, says.nudge]);

  useEffect(() => {
    if (tracker.status !== "loading") releaseHeight();
  }, [tracker.status]);

  const openedPattern = opened !== undefined && opened.id in coach.patterns;
  useEffect(() => {
    if (opened && !guest) rememberShape(openedShape(opened, ofSkill(sessions, opened.id), openedPattern));
  }, [opened, guest, sessions, openedPattern]);

  function history() {
    if (phone && !opened) flushSync(() => setTab("history")); // on the page before looking for its first row
    const main = document.querySelector<HTMLElement>("main:not([inert] *)");
    // a skill's page has a list for phones and one for desktop
    const rows = [...(main?.querySelectorAll<HTMLElement>("[data-rows] button") ?? [])];
    (rows.find((row) => row.checkVisibility()) ?? main)?.focus();
  }

  useShortcuts((key) => {
    if (tracker.status !== "ready" || !skills.length) return;
    const step = (by: number) => {
      const at = skills.findIndex((s) => s.id === openSkillId);
      openSkill(skills[at < 0 ? (by > 0 ? 0 : skills.length - 1) : (at + by + skills.length) % skills.length].id);
    };
    if (key === "l") setOpen({ kind: "session", skillId: opened?.id });
    if (key === "]") step(1);
    if (key === "[") step(-1);
    if (key === "h") history();
  });

  // the skill was deleted, or the address is wrong
  const lost = tracker.status === "ready" && openSkillId !== null && !opened;
  useEffect(() => {
    if (lost) window.history.replaceState(null, "", window.location.pathname);
  }, [lost]);

  if (tracker.status === "loading") return <DashboardSkeleton visitor={visitor} skillPage={Boolean(openSkillId)} guest={guest} />;

  if (tracker.status === "failed") {
    return (
      <Problem
        title="Couldn't load your practice"
        action={<button type="button" className="btn btn-primary" onClick={tracker.reload}>Try again</button>}
      >
        Everything you&apos;ve logged is safe. Check your connection and try again.
      </Problem>
    );
  }

  const view: ViewProps = {
    name,
    guest,
    skills,
    sessions,
    today,
    headline,
    streak,
    suggestion,
    coach,
    tab,
    onTab: (next) => {
      setTab(next);
      saveTab(next);
    },
    timer: timer && timedSkill ? { timer, skill: timedSkill, onOpen: () => setOpen({ kind: "timer" }), onFinish: finish } : undefined,
    onShare: sessions.length > 0 ? () => setOpen({ kind: "share" }) : undefined,
    onDisplay: () => setOpen({ kind: "display" }),
    onExport: () => setOpen({ kind: "export" }),
    onSignOut,
    onAddSkill: () => setOpen({ kind: "skill" }),
    onEditSkill: (skill) => setOpen({ kind: "skill", skill }),
    onSetGoal: ({ id, name, color }, hours) => {
      tracker.saveSkill({ name, color, goal_type: "weekly", goal_hours: hours }, id);
      setToast({ title: `Your goal for ${name}: ${formatDuration(hours * 60)} a week.`, id: crypto.randomUUID() });
    },
    onLog: (skillId) => setOpen({ kind: "session", skillId }),
    onOpenSkill: openSkill,
    onStartTimer: begin,
    onOpenSession: (session) => setOpen({ kind: "session", session }),
  };

  // above a phone's floating bar, which is taller with a timer
  const clear = view.timer ? "bottom-[calc(9rem+env(safe-area-inset-bottom))]" : "bottom-[calc(5.5rem+env(safe-area-inset-bottom))]";

  return (
    <>
      <Announcer timer={timer} skills={skills} sessions={sessions} streak={streak.current} />
      {view.timer ? <TimerTitle {...view.timer} /> : <PageTitle page={opened?.name ?? (guest ? "Demo" : "Dashboard")} />}
      <div role="alert" className={`pointer-events-none fixed inset-x-0 ${clear} z-30 flex justify-center px-4 md:bottom-6`}>
        {tracker.unsaved && <NotSaved {...tracker.unsaved} />}
      </div>

      {skills.length === 0 ? (
        <Welcome {...view} />
      ) : opened ? (
        <SkillPage key={opened.id} {...view} skill={opened} />
      ) : phone ? (
        <div className={arriving}><MobileDashboard {...view} /></div>
      ) : (
        <div className={arriving}><DesktopDashboard {...view} /></div>
      )}

      <div role="status" aria-live="polite" className={`pointer-events-none fixed inset-x-0 ${clear} z-50 flex justify-center px-4 md:bottom-6`}>
        {toast && !tracker.unsaved && <CheerToast key={toast.id} cheer={toast} />}
      </div>

      {open?.kind === "skill" && (
        <SkillDialog
          skill={open.skill}
          taken={skills.map((skill) => skill.color)}
          onClose={close}
          onSave={(input) => tracker.saveSkill(input, open.skill?.id)}
          onDelete={open.skill && (() => tracker.deleteSkill(open.skill!.id))}
        />
      )}
      {open?.kind === "share" && <ShareDialog skills={skills} sessions={sessions} today={today} onClose={close} />}
      {open?.kind === "display" && <DisplayDialog onClose={close} />}
      {open?.kind === "export" && <ExportDialog skills={skills} sessions={sessions} today={today} onClose={close} />}
      {open?.kind === "start" && <StartTimerDialog skills={skills} sessions={sessions} onStart={begin} onClose={close} />}
      {open?.kind === "timer" && view.timer && <TimerDialog {...view.timer} today={today} onClose={close} />}
      {open?.kind === "session" && (
        <SessionDialog
          skills={skills}
          session={open.session}
          questions={coach.questions}
          defaultSkillId={open.skillId ?? sessions[0]?.skill_id}
          onClose={close}
          timed={open.timed && { ...open.timed, onDiscard: () => setTimer(null) }}
          onSave={(input) => saveSession(input, open.session?.id, (open.timed && timer) ?? undefined)}
          onDelete={open.session && (() => tracker.deleteSession(open.session!.id))}
        />
      )}
    </>
  );
}

/** Before there is a skill. */
function Welcome(props: ViewProps) {
  return (
    <Main className="fade mx-auto flex w-full max-w-content flex-1 flex-col gap-6 px-4 py-4 sm:px-8">
      <header className="flex items-center justify-between">
        <Logo />
        <AccountMenu {...props} />
      </header>
      <section className="my-auto flex flex-col items-center gap-4 py-12 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-accent-subtle text-accent">
          <Flame className="size-8" aria-hidden />
        </span>
        <h1 className="text-2xl font-semibold">What are you learning, {firstName(props.name)}?</h1>
        <p className="max-w-sm text-text-secondary">Start with one skill. You can always add more later.</p>
        <button type="button" className="btn btn-primary" onClick={props.onAddSkill}>
          <Plus className="size-4" aria-hidden /> Add your first skill
        </button>
      </section>
    </Main>
  );
}

function NotSaved({ message, retry, discard }: NonNullable<Tracker["unsaved"]>) {
  return (
    <div className="card pop pointer-events-auto flex w-full max-w-md flex-col gap-3 p-4">
      <p className="flex items-start gap-2 text-sm">
        <CloudOff className="mt-0.5 size-4 shrink-0 text-error" aria-hidden />
        <span><strong className="font-semibold">{message}</strong> Check your connection and try again.</span>
      </p>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-bare" onClick={discard}>Discard</button>
        <button type="button" className="btn btn-primary" onClick={retry}>Try again</button>
      </div>
    </div>
  );
}
