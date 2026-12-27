"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import type { Session, Skill } from "@/lib/data";
import { addDays, toDay, weekday } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { longDay, monthName, plural } from "@/lib/format";

const WEEKS = 53;
const LEVELS = ["bg-heatmap-empty", "bg-heatmap-light", "bg-heatmap-medium", "bg-heatmap-heavy"];
const level = (minutes: number) => (minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : 3);
const ALL = "all";

export function Heatmap({ skills, sessions }: { skills: Skill[]; sessions: Session[] }) {
  const [filter, setFilter] = useState(ALL);
  const today = toDay(new Date());
  const start = addDays(today, -((weekday(today) + 6) % 7) - (WEEKS - 1) * 7); // a Monday
  const [focused, setFocused] = useState(today);
  const [detail, setDetail] = useState(today);
  const scroller = useRef<HTMLDivElement>(null);
  const active = skills.some((s) => s.id === filter) ? filter : ALL;

  // newest weeks first in view on narrow screens
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);

  const byDay = new Map<string, Session[]>();
  for (const session of sessions) {
    if (active !== ALL && session.skill_id !== active) continue;
    byDay.set(session.practiced_on, [...(byDay.get(session.practiced_on) ?? []), session]);
  }
  const minutesOn = (day: string) => (byDay.get(day) ?? []).reduce((sum, s) => sum + s.duration_minutes, 0);

  function describe(day: string) {
    const list = byDay.get(day);
    if (!list) return `${longDay(day)}: no practice`;
    const names = [...new Set(list.map((s) => skills.find((k) => k.id === s.skill_id)?.name))].join(", ");
    return `${longDay(day)}: ${formatDuration(minutesOn(day))} in ${plural(list.length, "session")} (${names})`;
  }

  // one tab stop for the grid; arrow keys move between days
  function move(event: React.KeyboardEvent) {
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = addDays(focused, step);
    if (next < start || next > today) return;
    setFocused(next);
    scroller.current?.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)?.focus();
  }

  const weeks = Array.from({ length: WEEKS }, (_, i) => addDays(start, i * 7));

  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Your past year</h2>
        <Select.Root value={active} onValueChange={setFilter}>
          <Select.Trigger aria-label="Filter heatmap by skill" className="btn btn-quiet text-sm font-medium">
            <Select.Value />
            <Select.Icon><ChevronDown className="size-4" /></Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content position="popper" sideOffset={6} align="end" className="card pop z-50 min-w-48 overflow-hidden">
              <Select.Viewport className="p-1.5">
                {[{ id: ALL, name: "All skills" }, ...skills].map((skill) => (
                  <Select.Item
                    key={skill.id}
                    value={skill.id}
                    className="flex min-h-11 items-center justify-between gap-4 rounded-lg px-3 text-sm outline-none data-highlighted:bg-bg-tertiary"
                  >
                    <Select.ItemText>{skill.name}</Select.ItemText>
                    <Select.ItemIndicator><Check className="size-4 text-accent" /></Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>

      <div ref={scroller} className="overflow-x-auto p-1">
        <div className="min-w-[46rem]">
          <div aria-hidden className="mb-1.5 grid grid-cols-[repeat(53,minmax(0,1fr))] gap-[3px] text-xs text-text-secondary">
            {weeks.map((week, i) => (
              <span key={week} className="whitespace-nowrap">
                {i > 0 && monthName(week) !== monthName(weeks[i - 1]) && i < WEEKS - 2 ? monthName(week) : ""}
              </span>
            ))}
          </div>
          <div onKeyDown={move} className="grid grid-flow-col grid-cols-[repeat(53,minmax(0,1fr))] grid-rows-[repeat(7,auto)] gap-[3px]">
            {Array.from({ length: WEEKS * 7 }, (_, index) => {
              const day = addDays(start, index);
              if (day > today) return <span key={day} className="aspect-square" />;
              return (
                <button
                  key={day}
                  type="button"
                  data-day={day}
                  tabIndex={day === focused ? 0 : -1}
                  title={describe(day)}
                  aria-label={describe(day)}
                  onClick={() => setDetail(day)}
                  onFocus={() => setDetail(day)}
                  onMouseEnter={() => setDetail(day)}
                  className={`aspect-square rounded-[3px] transition-transform hover:scale-125 ${LEVELS[level(minutesOn(day))]} ${
                    day === today ? "ring-2 ring-text-primary/70" : ""
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
        <p role="status">{describe(detail)}</p>
        <p aria-hidden className="flex items-center gap-1">
          Less
          {LEVELS.map((color) => <span key={color} className={`size-3 rounded-[3px] ${color}`} />)}
          More
        </p>
      </div>
    </div>
  );
}
