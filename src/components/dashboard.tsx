"use client";

import { useState } from "react";
import { type Session, type Skill, useTracker } from "@/lib/data";
import { addDays, toDay, weekday } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { type Streak, streakFor } from "@/lib/streaks";
import { primaryButton, quietButton } from "./dialog";
import { Heatmap } from "./heatmap";
import { SessionDialog } from "./session-dialog";
import { SkillDialog } from "./skill-dialog";

type Open =
  | { kind: "skill"; skill?: Skill }
  | { kind: "session"; session?: Session; skillId?: string }
  | null;

const total = (sessions: Session[]) => sessions.reduce((sum, s) => sum + s.duration_minutes, 0);

function streakText({ current, status }: Streak) {
  if (status === "broken") return "No current streak";
  return `🔥 ${current}-day streak${status === "at-risk" ? " (at risk: practice today)" : ""}`;
}

export function Dashboard({ name, onSignOut }: { name: string; onSignOut: () => void }) {
  const tracker = useTracker();
  const { skills, sessions } = tracker;
  const [open, setOpen] = useState<Open>(null);
  const [shown, setShown] = useState(10);
  const today = toDay(new Date());
  const weekStart = addDays(today, -((weekday(today) + 6) % 7)); // Monday
  const overall = streakFor(sessions.map((s) => s.practiced_on), today);
  const close = () => setOpen(null);

  if (tracker.status === "loading") return <main className="p-8 text-text-secondary">Loading your practice…</main>;
  if (tracker.status === "failed") {
    return (
      <main className="flex flex-col items-start gap-3 p-8">
        <p role="alert">Couldn&apos;t load your data. Check your connection and try again.</p>
        <button type="button" className={quietButton} onClick={tracker.reload}>Try again</button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-4 p-4 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Hello, {name}</h1>
        <div className="flex gap-2">
          <button type="button" className={quietButton} onClick={onSignOut}>Sign out</button>
          {skills.length > 0 && (
            <button type="button" className={primaryButton} onClick={() => setOpen({ kind: "session" })}>
              Log session
            </button>
          )}
        </div>
      </header>

      <p role="alert" className="text-error empty:hidden">{tracker.error}</p>

      {skills.length === 0 ? (
        <section className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="mb-4">Add your first skill to start tracking your practice.</p>
          <button type="button" className={primaryButton} onClick={() => setOpen({ kind: "skill" })}>Add a skill</button>
        </section>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              ["Overall streak", streakText(overall)],
              ["Longest streak", `${overall.longest} days`],
              ["Total practice", formatDuration(total(sessions))],
            ].map(([term, value]) => (
              <div key={term} className="rounded-xl border border-border bg-surface p-4">
                <dt className="text-sm text-text-secondary">{term}</dt>
                <dd className="text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>

          <Heatmap skills={skills} sessions={sessions} />

          <section aria-labelledby="skills-title" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 id="skills-title" className="text-lg font-bold">Skills</h2>
              <button type="button" className={quietButton} onClick={() => setOpen({ kind: "skill" })}>Add skill</button>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((skill) => {
                const own = sessions.filter((s) => s.skill_id === skill.id);
                const streak = streakFor(own.map((s) => s.practiced_on), today);
                const done =
                  skill.goal_type === "weekly" ? total(own.filter((s) => s.practiced_on >= weekStart)) : total(own);
                return (
                  <li key={skill.id} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4">
                    <h3 className="flex items-center gap-2 font-bold">
                      <span aria-hidden className="size-3 rounded-full" style={{ background: skill.color }} />
                      {skill.name}
                    </h3>
                    <p className="text-sm">{streakText(streak)}</p>
                    <p className="text-sm text-text-secondary">
                      {formatDuration(total(own))} · {own.length} sessions · best {streak.longest} days
                    </p>
                    {skill.goal_hours && (
                      <label className="text-sm text-text-secondary">
                        {formatDuration(done)} of {skill.goal_hours}h {skill.goal_type === "weekly" ? "this week" : "total"}
                        <progress
                          className="block h-2 w-full"
                          style={{ accentColor: skill.color }}
                          value={Math.min(done, skill.goal_hours * 60)}
                          max={skill.goal_hours * 60}
                        />
                      </label>
                    )}
                    <div className="mt-auto flex gap-2">
                      <button type="button" className={quietButton} onClick={() => setOpen({ kind: "session", skillId: skill.id })}>
                        Log<span className="sr-only"> {skill.name}</span>
                      </button>
                      <button type="button" className={quietButton} onClick={() => setOpen({ kind: "skill", skill })}>
                        Edit<span className="sr-only"> {skill.name}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="history-title" className="flex flex-col gap-2">
            <h2 id="history-title" className="text-lg font-bold">Recent sessions</h2>
            {sessions.length === 0 && <p className="text-text-secondary">No sessions yet. Log your first one.</p>}
            <ul className="flex flex-col gap-2">
              {sessions.slice(0, shown).map((session) => (
                <li key={session.id}>
                  <button
                    type="button"
                    onClick={() => setOpen({ kind: "session", session })}
                    className="w-full rounded-lg border border-border bg-surface p-3 text-left"
                  >
                    <span className="font-medium">{skills.find((s) => s.id === session.skill_id)?.name}</span>
                    <span className="text-sm text-text-secondary">
                      {" "}· {formatDuration(session.duration_minutes)} · {session.practiced_on}
                    </span>
                    {session.notes && <span className="line-clamp-2 block text-sm text-text-secondary">{session.notes}</span>}
                  </button>
                </li>
              ))}
            </ul>
            {sessions.length > shown && (
              <button type="button" className={`${quietButton} self-start`} onClick={() => setShown(shown + 20)}>Show more</button>
            )}
          </section>
        </>
      )}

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
          onSave={(input) => tracker.saveSession(input, open.session?.id)}
          onDelete={open.session && (() => tracker.deleteSession(open.session!.id))}
        />
      )}
    </main>
  );
}
