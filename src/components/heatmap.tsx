"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select } from "radix-ui";
import { useLayoutEffect, useRef, useState } from "react";
import type { Session, Skill } from "@/lib/data";
import { addDays, weekday, UNKNOWN_DAY } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { longDay, monthName, plural } from "@/lib/format";
import { LEVELS, level } from "@/lib/stats";

const WEEKS = 53;
const ALL = "all";

export function Heatmap({ skills, sessions, today, filterable = true }: { skills: Skill[]; sessions: Session[]; today: string; filterable?: boolean }) {
  const [filter, setFilter] = useState(ALL);
  const start = addDays(today, -((weekday(today) + 6) % 7) - (WEEKS - 1) * 7); // a Monday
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
  const minutesOn = (day: string) => (byDay.get(day) ?? []).reduce((sum, s) => sum + s.duration_minutes, 0);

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

  // until the date is known, month names would be in the wrong places, so hold them back
  const unknown = today === UNKNOWN_DAY;

  const weeks = Array.from({ length: WEEKS }, (_, i) => addDays(start, i * 7));

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Your past year</h2>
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
                    className="flex min-h-11 items-center justify-between gap-4 rounded-lg px-3 text-sm outline-none data-highlighted:bg-bg-tertiary"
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

      <div ref={scroller} className="overflow-x-auto p-1">
        <div className="min-w-[38rem]">
          <div aria-hidden className={`mb-1.5 grid grid-cols-[repeat(53,minmax(0,1fr))] gap-[3px] text-xs text-text-secondary ${unknown ? "invisible" : ""}`}>
            {weeks.map((week, i) => (
              <span key={week} className="whitespace-nowrap">
                {i > 0 && monthName(week) !== monthName(weeks[i - 1]) && i < WEEKS - 2 ? monthName(week) : ""}
              </span>
            ))}
          </div>
          <div onKeyDown={move} className="grid grid-flow-col grid-cols-[repeat(53,minmax(0,1fr))] grid-rows-[repeat(7,auto)] gap-[3px]">
            {Array.from({ length: WEEKS * 7 }, (_, index) => {
              const day = addDays(start, index);
              // this week's length depends on the date, so it is only filled in once known
              if (unknown && index >= (WEEKS - 1) * 7) return <span key={index} className="aspect-square" />;
              if (day > today) return <span key={index} className="aspect-square" />;
              return (
                <button
                  key={index} // not the date: when the placeholder learns today's date the cells update in place
                  type="button"
                  data-day={day}
                  tabIndex={day === focused ? 0 : -1}
                  aria-label={describe(day)}
                  onFocus={(event) => show(day, event.currentTarget)}
                  onMouseEnter={(event) => show(day, event.currentTarget)}
                  onMouseLeave={() => setTip(null)}
                  onBlur={() => setTip(null)}
                  className={`aspect-square rounded-[3px] hover:ring-2 hover:ring-text-primary/40 ${LEVELS[level(minutesOn(day))]} ${
                    day === today ? "ring-2 ring-text-primary/70" : ""
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <p aria-hidden className="mt-2 flex items-center justify-end gap-1 text-xs text-text-secondary">
        Less
        {LEVELS.map((color) => <span key={color} className={`size-3 rounded-[3px] ${color}`} />)}
        More
      </p>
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
