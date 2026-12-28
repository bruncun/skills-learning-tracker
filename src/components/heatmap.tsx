"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select } from "radix-ui";
import { useLayoutEffect, useRef, useState } from "react";
import type { Session, Skill } from "@/lib/data";
import { addDays, mondayOf } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { longDay, monthName, plural } from "@/lib/format";
import { yearSummary } from "@/lib/progress";
import { LEVELS, level, total } from "@/lib/stats";

const WEEKS = 53;
const ALL = "all";

export function Heatmap({ skills, sessions, today, filterable = true }: { skills: Skill[]; sessions: Session[]; today: string; filterable?: boolean }) {
  const [filter, setFilter] = useState(ALL);
  const start = addDays(mondayOf(today), (1 - WEEKS) * 7);
  const [focused, setFocused] = useState(today);
  const [tip, setTip] = useState<{ day: string; x: number; y: number } | null>(null);
  const show = (day: string, cell: HTMLElement) => {
    const box = cell.getBoundingClientRect();
    const x = Math.min(window.innerWidth - 150, Math.max(150, box.left + box.width / 2));
    setTip({ day, x, y: box.top });
  };
  const scroller = useRef<HTMLDivElement>(null);
  const active = skills.some((s) => s.id === filter) ? filter : ALL;

  // newest weeks first in view on narrow screens
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);

  const byDay = new Map<string, Session[]>();
  for (const session of sessions) {
    if (active !== ALL && session.skill_id !== active) continue;
    byDay.set(session.practiced_on, [...(byDay.get(session.practiced_on) ?? []), session]);
  }
  const minutesOn = (day: string) => total(byDay.get(day) ?? []);

  function describe(day: string) {
    const list = byDay.get(day);
    if (!list) return `${longDay(day)}: no practice`;
    const names = [...new Set(list.map((s) => skills.find((k) => k.id === s.skill_id)?.name))].join(", ");
    return `${longDay(day)}: ${formatDuration(minutesOn(day))} in ${plural(list.length, "session")} (${names})`;
  }

  // one tab stop for the grid; arrow keys move between days
  function move(event: React.KeyboardEvent) {
    if (event.key === "Escape") setTip(null);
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
      <div className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Your past year</h2>
        <div className="flex items-center gap-4">
        <p aria-hidden className="flex shrink-0 items-center gap-1 text-xs text-text-secondary">
          Less
          {LEVELS.map((color, i) => <span key={color} data-level={i} className={`size-3 rounded-[3px] ${color}`} />)}
          More
        </p>
        {filterable && <Select.Root value={active} onValueChange={setFilter}>
          <Select.Trigger aria-label="Filter heatmap by skill" className="rounded-lg">
            <span className="btn btn-quiet min-h-9 rounded-lg px-3 text-sm font-medium">
            {/* named here so the label is there on the first paint, not filled in after the list mounts */}
            <Select.Value>{skills.find((skill) => skill.id === active)?.name ?? "All skills"}</Select.Value>
            <Select.Icon><ChevronDown className="size-4" /></Select.Icon>
            </span>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content position="popper" sideOffset={6} align="end" className="card pop z-50 min-w-48 overflow-hidden">
              <Select.Viewport className="p-1.5">
                {[{ id: ALL, name: "All skills" }, ...skills].map((skill) => (
                  <Select.Item
                    key={skill.id}
                    value={skill.id}
                    className="menu-item justify-between gap-4"
                  >
                    <Select.ItemText>{skill.name}</Select.ItemText>
                    <Select.ItemIndicator><Check className="size-4 text-accent" /></Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>}
        </div>
      </div>

      <div ref={scroller} className="overflow-x-auto p-1">
        <div className="heatmap-width">
          <div aria-hidden className="mb-1.5 grid grid-cols-[repeat(53,minmax(0,1fr))] gap-[3px] text-xs text-text-secondary">
            {weeks.map((week, i) => (
              <span key={week} className="whitespace-nowrap">
                {i > 0 && monthName(week) !== monthName(weeks[i - 1]) && i < WEEKS - 2 ? monthName(week) : ""}
              </span>
            ))}
          </div>
          <div role="group" aria-label="Practice by day. Arrow keys move between days." onKeyDown={move} className="grid grid-flow-col grid-cols-[repeat(53,minmax(0,1fr))] grid-rows-[repeat(7,auto)] gap-[3px]">
            {Array.from({ length: WEEKS * 7 }, (_, index) => {
              const day = addDays(start, index);
              if (day > today) return <span key={day} className="aspect-square" />;
              return (
                <button
                  key={day}
                  type="button"
                  data-day={day}
                  data-level={level(minutesOn(day))}
                  tabIndex={day === focused ? 0 : -1}
                  aria-label={describe(day)}
                  onFocus={(event) => show(day, event.currentTarget)}
                  onMouseEnter={(event) => show(day, event.currentTarget)}
                  onMouseLeave={() => setTip(null)}
                  onBlur={() => setTip(null)}
                  style={{ animationDelay: `${Math.floor(index / 7) * 8 + (index % 7) * 15}ms` }}
                  className={`${minutesOn(day) ? "lit " : ""}aspect-square rounded-[3px] motion-safe:transition-[background-color] motion-safe:duration-200 hover:ring-2 hover:ring-text-primary/40 ${LEVELS[level(minutesOn(day))]} ${
                    day === today ? "ring-2 ring-text-primary/70" : ""
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* read out again when the filter changes. What it says is on the page already, in the totals and the squares */}
      <p role="status" className="sr-only">{yearSummary(active === ALL ? sessions : sessions.filter((s) => s.skill_id === active), start, today)}</p>
      {tip && (
        <p
          aria-hidden
          className="fade pointer-events-none fixed z-50 w-max max-w-72 -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-lg bg-text-primary px-3 py-2 text-xs text-bg-primary shadow-lg"
          style={{ left: tip.x, top: tip.y }}
        >
          {describe(tip.day)}
        </p>
      )}
    </div>
  );
}
