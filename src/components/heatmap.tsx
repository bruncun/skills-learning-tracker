"use client";

import { useEffect, useRef, useState } from "react";
import type { Session, Skill } from "@/lib/data";
import { addDays, toDay, weekday } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";

const WEEKS = 53;
const LEVELS = ["bg-heatmap-empty", "bg-heatmap-light", "bg-heatmap-medium", "bg-heatmap-heavy"];
const level = (minutes: number) => (minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : 3);
const label = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { timeZone: "UTC", dateStyle: "medium" });

export function Heatmap({ skills, sessions }: { skills: Skill[]; sessions: Session[] }) {
  const [filter, setFilter] = useState("");
  const [detail, setDetail] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const today = toDay(new Date());
  const start = addDays(today, -weekday(today) - (WEEKS - 1) * 7);

  // newest weeks first in view on narrow screens
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);

  const byDay = new Map<string, Session[]>();
  for (const session of sessions) {
    if (filter && session.skill_id !== filter) continue;
    byDay.set(session.practiced_on, [...(byDay.get(session.practiced_on) ?? []), session]);
  }

  function describe(day: string) {
    const list = byDay.get(day);
    if (!list) return `${label(day)}: no practice`;
    const total = list.reduce((sum, s) => sum + s.duration_minutes, 0);
    const names = [...new Set(list.map((s) => skills.find((k) => k.id === s.skill_id)?.name))].join(", ");
    return `${label(day)}: ${formatDuration(total)}, ${list.length} session${list.length > 1 ? "s" : ""} (${names})`;
  }

  return (
    <section aria-labelledby="heatmap-title" className="min-w-0 rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="heatmap-title" className="text-lg font-bold">Practice over the past year</h2>
        <select
          aria-label="Filter heatmap by skill"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="min-h-11 rounded-md border border-border bg-bg-primary px-3 text-sm"
        >
          <option value="">All skills</option>
          {skills.map((skill) => (
            <option key={skill.id} value={skill.id}>
              {skill.name}
            </option>
          ))}
        </select>
      </div>
      <div ref={scroller} className="overflow-x-auto pb-2">
        <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
          {Array.from({ length: WEEKS * 7 }, (_, index) => {
            const day = addDays(start, index);
            if (day > today) return <span key={day} className="size-4" />;
            const minutes = (byDay.get(day) ?? []).reduce((sum, s) => sum + s.duration_minutes, 0);
            return (
              <button
                key={day}
                type="button"
                title={describe(day)}
                aria-label={describe(day)}
                onClick={() => setDetail(day)}
                onMouseEnter={() => setDetail(day)}
                className={`size-4 rounded-sm ${LEVELS[level(minutes)]} ${day === today ? "outline-2 outline-text-primary" : ""}`}
              />
            );
          })}
        </div>
      </div>
      <p role="status" className="mt-2 text-sm text-text-secondary">
        {detail ? describe(detail) : "Select a day to see details."}
      </p>
    </section>
  );
}
