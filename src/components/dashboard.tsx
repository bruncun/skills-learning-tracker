"use client";

import { CircleCheck, Flame, LogOut, Pencil, Plus } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useEffect, useState } from "react";
import { type Session, type SessionInput, type Skill, useTracker } from "@/lib/data";
import { addDays, toDay, weekday } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { friendlyDay, plural, weekdayLetter } from "@/lib/format";
import { streakFor } from "@/lib/streaks";
import { Heatmap } from "./heatmap";
import { SessionDialog } from "./session-dialog";
import { SkillDialog } from "./skill-dialog";
import { Logo, ProgressRing } from "./ui";

type Open =
  | { kind: "skill"; skill?: Skill }
  | { kind: "session"; session?: Session; skillId?: string }
  | null;

const total = (sessions: Session[]) => sessions.reduce((sum, s) => sum + s.duration_minutes, 0);

export function Dashboard({ name, onSignOut }: { name: string; onSignOut: () => void }) {
  const tracker = useTracker();
  const { skills, sessions } = tracker;
  const [open, setOpen] = useState<Open>(null);
  const [shown, setShown] = useState(5);
  const [toast, setToast] = useState("");
  const today = toDay(new Date());
  const weekStart = addDays(today, -((weekday(today) + 6) % 7)); // Monday
  const days = sessions.map((s) => s.practiced_on);
  const overall = streakFor(days, today);
  const weekMinutes = total(sessions.filter((s) => s.practiced_on >= weekStart));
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

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-primary/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-content items-center justify-between gap-3 px-4 sm:px-8">
          <Logo />
          <div className="flex items-center gap-3">
            {skills.length > 0 && (
              <button type="button" className="btn btn-primary" onClick={() => setOpen({ kind: "session" })}>
                <Plus className="size-4" strokeWidth={3} aria-hidden />
                <span>Log<span className="max-sm:sr-only"> session</span></span>
              </button>
            )}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger aria-label="Account menu" className="font-heading flex size-11 items-center justify-center rounded-full bg-bg-tertiary font-bold uppercase">
                {name.trim().charAt(0) || "?"}
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" sideOffset={8} className="card pop z-50 min-w-48 p-1.5">
                  <DropdownMenu.Label className="px-3 py-2 text-sm text-text-secondary">{name}</DropdownMenu.Label>
                  <DropdownMenu.Item onSelect={onSignOut} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm outline-none data-highlighted:bg-bg-tertiary">
                    <LogOut className="size-4" aria-hidden /> Sign out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-content flex-col gap-5 px-4 py-6 sm:px-8 sm:py-8">
        {tracker.status === "loading" ? (
          <div aria-busy="true" className="flex flex-col gap-5">
            <p className="sr-only">Loading your practice…</p>
            {["h-16", "h-56", "h-64"].map((height) => <div key={height} className={`card motion-safe:animate-pulse ${height}`} />)}
          </div>
        ) : tracker.status === "failed" ? (
          <div className="card flex flex-col items-center gap-4 p-10 text-center">
            <p role="alert">Couldn&apos;t load your data. Check your connection and try again.</p>
            <button type="button" className="btn btn-quiet" onClick={tracker.reload}>Try again</button>
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-2xl font-bold">Hello, {name.split(" ")[0]}</h1>
              <p className="text-text-secondary">{skills.length ? headline : "Let's set up your practice journal."}</p>
            </div>

            <p role="alert" className="rounded-xl bg-error/10 px-4 py-3 text-sm text-error empty:hidden">{tracker.error}</p>

            {skills.length === 0 ? (
              <section className="card rise flex flex-col items-center gap-4 px-6 py-16 text-center">
                <span className="flex size-16 items-center justify-center rounded-full bg-accent-subtle text-accent">
                  <Flame className="size-8" aria-hidden />
                </span>
                <h2 className="text-xl font-bold">What are you learning?</h2>
                <p className="max-w-sm text-text-secondary">Add your first skill to start tracking. Each session you log builds your streak and fills your calendar.</p>
                <button type="button" className="btn btn-primary" onClick={() => setOpen({ kind: "skill" })}>
                  <Plus className="size-4" strokeWidth={3} aria-hidden /> Add your first skill
                </button>
              </section>
            ) : (
              <>
                <section aria-label="Streak and activity" className="card rise grid gap-px overflow-hidden bg-border-subtle lg:grid-cols-[17rem_minmax(0,1fr)]">
                  <div className="flex flex-col justify-between gap-6 bg-surface bg-linear-to-br from-streak/15 to-transparent to-60% p-6">
                    <div>
                      <p className="text-sm font-semibold text-text-secondary">Current streak</p>
                      <p className="mt-2 flex items-center gap-3">
                        <Flame
                          className={`size-12 ${overall.status === "broken" ? "text-text-tertiary" : "fill-streak/30 text-streak"} ${overall.status === "at-risk" ? "opacity-60" : ""}`}
                          aria-hidden
                        />
                        <span className="font-heading text-6xl font-bold tabular-nums">{overall.current}</span>
                        <span className="self-end pb-2 text-text-secondary">{overall.current === 1 ? "day" : "days"}</span>
                      </p>
                      {overall.status === "at-risk" && <p className="mt-1 text-sm font-semibold text-warning">At risk until you practice</p>}
                    </div>
                    <ol aria-label="This week" className="grid grid-cols-7 gap-1.5 text-center text-xs text-text-secondary">
                      {Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((day) => {
                        const done = days.includes(day);
                        return (
                          <li key={day}>
                            <span aria-hidden>{weekdayLetter(day)}</span>
                            <span
                              className={`mt-1 flex aspect-square items-center justify-center rounded-full border ${
                                done ? "border-streak bg-streak text-bg-primary" : day === today ? "border-streak border-dashed" : "border-border"
                              }`}
                            >
                              {done && <Flame className="size-3.5 fill-current" aria-hidden />}
                              <span className="sr-only">{`${friendlyDay(day, today)}: ${done ? "practiced" : "no practice"}`}</span>
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                    <dl className="grid grid-cols-2 gap-3">
                      {[
                        ["This week", formatDuration(weekMinutes)],
                        ["All time", formatDuration(total(sessions))],
                        ["Best streak", plural(overall.longest, "day")],
                        ["Sessions", String(sessions.length)],
                      ].map(([term, value]) => (
                        <div key={term}>
                          <dt className="text-xs text-text-secondary">{term}</dt>
                          <dd className="font-heading text-lg font-bold tabular-nums">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div className="flex min-w-0 flex-col justify-center bg-surface p-4 sm:p-6">
                    <Heatmap skills={skills} sessions={sessions} />
                  </div>
                </section>

                <section aria-labelledby="skills-title" className="mt-3 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2 id="skills-title" className="text-xl font-bold">Skills</h2>
                    <button type="button" className="btn btn-quiet" onClick={() => setOpen({ kind: "skill" })}>
                      <Plus className="size-4" aria-hidden /> Add skill
                    </button>
                  </div>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {skills.map((skill) => {
                      const own = sessions.filter((s) => s.skill_id === skill.id);
                      const streak = streakFor(own.map((s) => s.practiced_on), today);
                      const done = skill.goal_type === "weekly" ? total(own.filter((s) => s.practiced_on >= weekStart)) : total(own);
                      const ratio = skill.goal_hours ? done / (skill.goal_hours * 60) : 0;
                      return (
                        <li
                          key={skill.id}
                          className="card rise flex flex-col gap-4 p-5"
                          style={{ backgroundImage: `linear-gradient(145deg, color-mix(in srgb, ${skill.color} 14%, transparent), transparent 55%)` }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="flex items-center gap-2 text-lg font-bold">
                                <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: skill.color }} />
                                <span className="truncate">{skill.name}</span>
                              </h3>
                              <p className="font-heading mt-2 text-3xl font-bold tabular-nums">{formatDuration(total(own))}</p>
                              <p className="text-sm text-text-secondary">{plural(own.length, "session")}</p>
                            </div>
                            {skill.goal_hours ? (
                              <ProgressRing value={ratio} color={skill.color} label={`${Math.round(ratio * 100)}% of goal`}>
                                {Math.round(ratio * 100)}%
                              </ProgressRing>
                            ) : null}
                          </div>
                          <p className="text-sm text-text-secondary">
                            {skill.goal_hours
                              ? `${formatDuration(done)} of ${skill.goal_hours}h ${skill.goal_type === "weekly" ? "this week" : "in total"}`
                              : "No goal set"}
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                            <p className="flex items-center gap-1.5 text-sm font-medium">
                              <Flame className={`size-4 ${streak.current ? "fill-streak/30 text-streak" : "text-text-tertiary"}`} aria-hidden />
                              {streak.current ? `${streak.current}-day streak` : "No streak yet"}
                              {streak.status === "at-risk" && <span className="text-warning">at risk</span>}
                            </p>
                            <div className="flex gap-1">
                              <button type="button" aria-label={`Edit ${skill.name}`} className="btn w-11 px-0 text-text-secondary hover:bg-bg-tertiary" onClick={() => setOpen({ kind: "skill", skill })}>
                                <Pencil className="size-4" />
                              </button>
                              <button type="button" aria-label={`Log ${skill.name}`} className="btn btn-quiet w-11 px-0" onClick={() => setOpen({ kind: "session", skillId: skill.id })}>
                                <Plus className="size-5" />
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>

                <section aria-labelledby="history-title" className="mt-3 flex flex-col gap-3">
                  <h2 id="history-title" className="text-xl font-bold">Recent sessions</h2>
                  {sessions.length === 0 ? (
                    <p className="card p-6 text-center text-text-secondary">No sessions yet. Practice a little, then log it here.</p>
                  ) : (
                    <ul className="card divide-y divide-border-subtle overflow-hidden">
                      {sessions.slice(0, shown).map((session) => {
                        const skill = skills.find((s) => s.id === session.skill_id);
                        return (
                          <li key={session.id}>
                            <button type="button" onClick={() => setOpen({ kind: "session", session })} className="flex w-full items-center gap-4 p-4 text-left hover:bg-bg-tertiary/50">
                              <span
                                aria-hidden
                                className="font-heading flex size-11 shrink-0 items-center justify-center rounded-xl font-bold uppercase"
                                style={{ background: `color-mix(in srgb, ${skill?.color} 20%, transparent)` }}
                              >
                                {skill?.name.charAt(0)}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold">{skill?.name}</span>
                                {session.notes && <span className="block truncate text-sm text-text-secondary">{session.notes}</span>}
                              </span>
                              <span className="shrink-0 text-right">
                                <span className="font-heading block font-bold tabular-nums">{formatDuration(session.duration_minutes)}</span>
                                <span className="block text-sm text-text-secondary">{friendlyDay(session.practiced_on, today)}</span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {sessions.length > shown && (
                    <button type="button" className="btn btn-quiet self-center" onClick={() => setShown(shown + 20)}>Show more</button>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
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
