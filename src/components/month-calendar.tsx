"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { Session } from "@/lib/data";
import { addDays, mondayOf } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { longDay, monthAndYear } from "@/lib/format";
import { monthSummary } from "@/lib/progress";
import { LEVELS, level, total } from "@/lib/stats";

/** The phone calendar: one month with tappable days. */
export function MonthCalendar({
  sessions,
  today,
  selected,
  onSelect,
}: {
  sessions: Session[];
  today: string;
  selected: string | null;
  onSelect: (day: string) => void;
}) {
  const [month, setMonth] = useState((selected ?? today).slice(0, 7));
  const [turned, setTurned] = useState(false); // only the month shown first lights up in a wave
  const first = `${month}-01`;
  const start = mondayOf(first);
  const shift = (by: number) => {
    const date = new Date(`${first}T00:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + by);
    setMonth(date.toISOString().slice(0, 7));
    setTurned(true);
  };
  // always six rows, so switching months never changes the height
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));

  return (
    <div className={`card p-3 ${turned ? "" : "arriving"}`}>
      <div className="mb-1 flex items-center justify-between">
        <button type="button" aria-label="Previous month" className="btn btn-bare btn-icon" onClick={() => shift(-1)}>
          <ChevronLeft className="size-5" />
        </button>
        <h2 className="text-lg font-medium" aria-live="polite">{monthAndYear(first)}<span className="sr-only">: {monthSummary(sessions, month)}</span></h2>
        <button type="button" aria-label="Next month" className="btn btn-bare btn-icon disabled:opacity-30" disabled={month >= today.slice(0, 7)} onClick={() => shift(1)}>
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {["M", "T", "W", "T", "F", "S", "S"].map((letter, i) => (
          <span key={i} aria-hidden className="pb-1 text-center text-xs text-text-secondary">{letter}</span>
        ))}
        {days.map((day, i) => {
          if (!day.startsWith(month)) return <span key={day} className="aspect-[6/5] min-h-[2.1rem] w-full" />;
          const minutes = total(sessions.filter((s) => s.practiced_on === day));
          return (
            <button
              key={day}
              type="button"
              disabled={day > today}
              aria-pressed={day === selected}
              aria-label={`${longDay(day)}: ${minutes ? formatDuration(minutes) : "no practice"}`}
              onClick={() => onSelect(day)}
              style={{ animationDelay: `${i * 15}ms` }}
              className={`${minutes ? "lit " : ""}relative flex aspect-[6/5] min-h-[2.1rem] w-full items-center justify-center rounded-md text-sm font-medium disabled:bg-transparent disabled:opacity-30 ${level(minutes) ? LEVELS[level(minutes)] : "text-text-secondary"} ${
                ["", "", "text-black", "text-heatmap-ink"][level(minutes)]
              } ${day === selected ? "ring-2 ring-text-primary" : day === today ? "ring-1 ring-accent" : ""}`}
            >
              {Number(day.slice(8))}
              {/* one to three dots, so the amount doesn't rest on color */}
              <span aria-hidden className="absolute inset-x-0 bottom-1 flex justify-center gap-0.5">
                {Array.from({ length: level(minutes) }, (_, i) => <i key={i} className="size-1 rounded-full bg-current forced-color-adjust-none" />)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
