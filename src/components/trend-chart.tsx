"use client";

import { useState } from "react";
import { addDays } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { monthName, shortDay } from "@/lib/format";
import { type Bucket, ticks } from "@/lib/progress";

/** Practice per week or month: one bar each, with an optional weekly goal line. */
export function TrendChart({ buckets, unit, color, goal }: { buckets: Bucket[]; unit: "week" | "month"; color: string; goal?: number }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const scale = ticks(Math.max(goal ?? 0, ...buckets.map((b) => b.minutes)));
  const top = scale[scale.length - 1];
  const last = buckets.length - 1;
  const at = (minutes: number) => `${(minutes / top) * 100}%`;
  const name = (i: number) => {
    if (i === last) return `This ${unit} so far`;
    const { start } = buckets[i];
    return unit === "month" ? `${monthName(start)} ${start.slice(0, 4)}` : `${shortDay(start)} – ${shortDay(addDays(start, 6))}`;
  };

  return (
    <figure>
      {/* screen readers have the table below; this reads one bar at a time from the keyboard */}
      <div
        role="group"
        tabIndex={0}
        aria-label={`Practice per ${unit}. Left and right arrows show each one.`}
        onKeyDown={(event) => {
          const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
          if (event.key === "Escape") setHovered(null);
          if (!step) return;
          event.preventDefault();
          setHovered(hovered === null ? last : Math.min(last, Math.max(0, hovered + step)));
        }}
        onBlur={() => setHovered(null)}
        className="rounded-xl outline-offset-4"
      >
      <p role="status" className="sr-only">{hovered !== null && `${name(hovered)}: ${buckets[hovered].minutes ? formatDuration(buckets[hovered].minutes) : "no practice"}`}</p>
      <div aria-hidden className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-xs text-text-secondary tabular-nums">
        <div className="relative w-8">
          {scale.map((tick) => (
            <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: at(tick) }}>
              <span data-mask="text">{tick ? formatDuration(tick) : "0"}</span>
            </span>
          ))}
        </div>
        <div className="relative h-44">
          {scale.map((tick) => (
            <span key={tick} className={`absolute inset-x-0 border-t ${tick ? "border-border-subtle" : "border-border"}`} style={{ bottom: at(tick) }} />
          ))}
          <div className="absolute inset-0 grid auto-cols-fr grid-flow-col" onMouseLeave={() => setHovered(null)}>
            {buckets.map(({ start, minutes }, i) => (
              <div
                key={start}
                onMouseEnter={() => setHovered(i)}
                onClick={() => setHovered(hovered === i ? null : i)}
                className="relative flex items-end justify-center"
              >
                <span
                  className={`grow-up w-3/5 max-w-6 forced-color-adjust-none rounded-t-[4px] motion-safe:transition-[height,opacity] motion-safe:duration-300 ${hovered !== null && hovered !== i ? "opacity-45" : ""}`}
                  style={{ animationDelay: `${i * 20}ms`, height: at(minutes), minHeight: minutes ? 3 : 0, background: `light-dark(${color}, color-mix(in srgb, ${color} 78%, white))` }}
                />
                {hovered === i && (
                  <span
                    className={`pointer-events-none absolute z-10 mb-2 rounded-lg bg-text-primary px-3 py-2 whitespace-nowrap text-bg-primary shadow-lg ${
                      i < 2 ? "left-0" : i > last - 2 ? "right-0" : "left-1/2 -translate-x-1/2"
                    }`}
                    style={{ bottom: at(minutes) }}
                  >
                    <strong className="font-semibold">{minutes ? formatDuration(minutes) : "No practice"}</strong> · {name(i)}
                  </span>
                )}
              </div>
            ))}
          </div>
          {goal && (
            <span className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-text-secondary/70" style={{ bottom: at(goal) }}>
              <span className="absolute right-0 bottom-1 rounded bg-surface/85 px-1 font-semibold">Goal {formatDuration(goal)}</span>
            </span>
          )}
        </div>
        <div className="col-start-2 mt-2 grid auto-cols-fr grid-flow-col text-center">
          {buckets.map(({ start }, i) => {
            const label = unit === "month" || i === 0 || monthName(start) !== monthName(buckets[i - 1].start);
            return <span key={start} className="flex justify-center whitespace-nowrap">{label ? monthName(start) : ""}</span>;
          })}
        </div>
      </div>
      </div>
      <table className="sr-only">
        <caption>Practice per {unit}{goal ? `, with a goal of ${formatDuration(goal)}` : ""}</caption>
        <thead><tr><th scope="col">{unit === "week" ? "Week" : "Month"}</th><th scope="col">Practiced</th></tr></thead>
        <tbody>
          {buckets.map(({ start, minutes }, i) => (
            <tr key={start}><th scope="row">{name(i)}</th><td>{minutes ? formatDuration(minutes) : "No practice"}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
