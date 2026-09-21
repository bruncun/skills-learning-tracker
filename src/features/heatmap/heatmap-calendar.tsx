"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { InlineFeedback, SelectField } from "@/components/ui";
import type { HeatmapDataset, HeatmapDay, HeatmapQuery, HeatmapSkill } from "./domain";

type HeatmapCalendarProps = Readonly<{
  dataset?: HeatmapDataset;
  error?: string;
  isLoading?: boolean;
  onQueryChange?: (query: HeatmapQuery) => void;
  onRetry?: () => void;
  skills: HeatmapSkill[];
}>;

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const formatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
  year: "numeric",
});
const shortMonthFormatter = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

function dateAtNoon(value: string): Date {
  return new Date(`${value}T12:00:00.000Z`);
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(value: string, days: number): string {
  const date = dateAtNoon(value);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate(date);
}

function shiftQuery(query: HeatmapQuery, days: number): HeatmapQuery {
  return {
    ...query,
    endDate: addDays(query.endDate, days),
    startDate: addDays(query.startDate, days),
  };
}

function dayLabel(day: HeatmapDay): string {
  const date = formatter.format(dateAtNoon(day.date));
  if (day.isFuture) return `${date}. Future date; no activity can be recorded.`;
  if (!day.totalMinutes) return `${date}. No practice activity.`;
  const skills = day.skills
    .map((skill) => `${skill.skill.name}, ${skill.totalMinutes} minutes`)
    .join("; ");
  return `${date}. ${day.totalMinutes} minutes across ${day.sessionCount} ${day.sessionCount === 1 ? "session" : "sessions"}. ${skills}.`;
}

function intensityClass(day: HeatmapDay): string {
  if (day.isFuture) return "bg-[var(--color-bg-tertiary)] opacity-55";
  return {
    none: "bg-[var(--color-heatmap-empty)]",
    low: "bg-[var(--color-heatmap-light)]",
    medium: "bg-[var(--color-heatmap-medium)]",
    high: "bg-[var(--color-heatmap-heavy)]",
    "very-high":
      "bg-[var(--color-heatmap-heavy)] ring-2 ring-inset ring-[var(--color-text-primary)]",
  }[day.intensity];
}

function detailsFor(day: HeatmapDay) {
  return (
    <div className="grid gap-1">
      <p className="m-0 font-semibold">{formatter.format(dateAtNoon(day.date))}</p>
      <p className="m-0">
        {day.totalMinutes} minutes · {day.sessionCount}{" "}
        {day.sessionCount === 1 ? "session" : "sessions"}
      </p>
      {day.skills.length ? (
        <ul className="m-0 list-disc pl-4">
          {day.skills.map((skill) => (
            <li key={skill.skill.id}>
              {skill.skill.name}: {skill.totalMinutes} minutes
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0">No activity recorded.</p>
      )}
    </div>
  );
}

/** Fixture-backed, keyboard-accessible activity calendar. It never fetches data. */
export function HeatmapCalendar({
  dataset,
  error,
  isLoading = false,
  onQueryChange,
  onRetry,
  skills,
}: HeatmapCalendarProps) {
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [isCompact, setIsCompact] = useState(false);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const root = useRef<HTMLElement | null>(null);
  const selectId = useId();
  const days = dataset?.days ?? [];
  const visibleDays = isCompact ? days.slice(-91) : days;
  const firstWeekday = visibleDays[0] ? dateAtNoon(visibleDays[0].date).getUTCDay() : 0;
  const weekColumns = Math.ceil((firstWeekday + visibleDays.length) / 7);
  const monthMarkers = visibleDays.flatMap((day, index) =>
    index === 0 || day.date.endsWith("-01")
      ? [
          {
            column: Math.floor((firstWeekday + index) / 7) + 1,
            label: shortMonthFormatter.format(dateAtNoon(day.date)),
          },
        ]
      : [],
  );
  const openDay = visibleDays.find((day) => day.date === openDate);
  const rangeDays = visibleDays.length || 1;
  const canMoveNext = Boolean(dataset && !visibleDays.at(-1)?.isFuture);

  useEffect(() => {
    const closeOutside = (event: MouseEvent | TouchEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpenDate(null);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const update = () => setIsCompact(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const moveFocus = (index: number, direction: number) => {
    const target = Math.max(0, Math.min(visibleDays.length - 1, index + direction));
    buttons.current[target]?.focus();
  };
  const handleDayKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const directions: Record<string, number> = {
      ArrowDown: 7,
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
    };
    if (event.key in directions) {
      event.preventDefault();
      moveFocus(index, directions[event.key]);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocus(index, -index);
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocus(index, visibleDays.length - index - 1);
    } else if (event.key === "Escape") setOpenDate(null);
  };
  const changeRange = (daysToMove: number) => {
    if (dataset) onQueryChange?.(shiftQuery(dataset.query, daysToMove));
  };
  const changeSkill = (event: React.ChangeEvent<HTMLSelectElement>) => {
    if (!dataset) return;
    const skillId = event.target.value || undefined;
    onQueryChange?.({ ...dataset.query, ...(skillId ? { skillId } : { skillId: undefined }) });
  };

  return (
    <section
      ref={root}
      aria-labelledby="heatmap-heading"
      className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="heatmap-heading" className="m-0 text-xl font-semibold">
            Practice activity
          </h2>
        </div>
        <div className="min-w-44 sm:w-52">
          <SelectField
            id={selectId}
            label="Skill"
            value={dataset?.query.skillId ?? ""}
            onChange={changeSkill}
            disabled={!dataset || isLoading}
          >
            <option value="">All skills</option>
            {skills.map((skill) => (
              <option key={skill.id} value={skill.id}>
                {skill.name}
              </option>
            ))}
          </SelectField>
        </div>
      </div>

      {isLoading ? (
        <p aria-live="polite" className="mt-6 text-sm">
          Loading practice activity…
        </p>
      ) : null}
      {error ? (
        <div className="mt-6 grid gap-3">
          <InlineFeedback severity="error">{error}</InlineFeedback>
          {onRetry ? (
            <button className="w-fit font-medium underline" onClick={onRetry} type="button">
              Try again
            </button>
          ) : null}
        </div>
      ) : null}
      {dataset && !isLoading && !error ? (
        <>
          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              aria-label="Show previous date range"
              className="grid size-11 place-items-center rounded-[var(--radius-md)] border border-[var(--color-border)]"
              onClick={() => changeRange(-rangeDays)}
              type="button"
            >
              <ChevronLeft aria-hidden="true" size={18} />
            </button>
            <p className="m-0 text-center text-sm font-medium" aria-live="polite">
              {shortMonthFormatter.format(
                dateAtNoon(visibleDays[0]?.date ?? dataset.query.startDate),
              )}{" "}
              {(visibleDays[0]?.date ?? dataset.query.startDate).slice(0, 4)} –{" "}
              {shortMonthFormatter.format(
                dateAtNoon(visibleDays.at(-1)?.date ?? dataset.query.endDate),
              )}{" "}
              {(visibleDays.at(-1)?.date ?? dataset.query.endDate).slice(0, 4)}
            </p>
            <button
              aria-label="Show next date range"
              className="grid size-11 place-items-center rounded-[var(--radius-md)] border border-[var(--color-border)] disabled:cursor-not-allowed disabled:opacity-45"
              disabled={!canMoveNext}
              onClick={() => changeRange(rangeDays)}
              type="button"
            >
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          </div>
          <p className="sr-only" id="heatmap-summary">
            {dataset.summaryText}
          </p>
          {visibleDays.some((day) => day.totalMinutes) ? (
            <div className="mt-6 overflow-x-auto pb-2" aria-describedby="heatmap-summary">
              <div className="flex w-max gap-2 pt-5">
                <div
                  aria-hidden="true"
                  className="grid grid-rows-7 gap-1 pt-0.5 text-right text-[0.625rem] leading-4 text-[var(--color-text-secondary)]"
                >
                  {weekdayLabels.map((label) => (
                    <span key={label}>{label.slice(0, 1)}</span>
                  ))}
                </div>
                <div className="grid gap-1 [--heatmap-cell:1rem] sm:[--heatmap-cell:1.25rem]">
                  <div
                    aria-hidden="true"
                    className="grid h-4 items-end text-[0.625rem] leading-none text-[var(--color-text-secondary)]"
                    style={{ gridTemplateColumns: `repeat(${weekColumns}, var(--heatmap-cell))` }}
                  >
                    {monthMarkers.map(({ column, label }) => (
                      <span key={`${column}-${label}`} style={{ gridColumnStart: column }}>
                        {label}
                      </span>
                    ))}
                  </div>
                  <div
                    aria-label="Practice heatmap calendar"
                    className="grid gap-1"
                    role="grid"
                    style={{
                      gridTemplateColumns: `repeat(${weekColumns}, var(--heatmap-cell))`,
                      gridTemplateRows: "repeat(7, var(--heatmap-cell))",
                    }}
                  >
                    {visibleDays.map((day, index) => {
                      const isToday = day.date === dataset.query.endDate;
                      return (
                        <button
                          aria-describedby="heatmap-summary"
                          aria-expanded={openDate === day.date}
                          aria-label={dayLabel(day)}
                          className="relative -m-1 grid size-6 place-items-center rounded-[var(--radius-sm)] focus-visible:z-10"
                          key={day.date}
                          onClick={() =>
                            setOpenDate((current) => (current === day.date ? null : day.date))
                          }
                          onFocus={() => setOpenDate(day.date)}
                          onKeyDown={(event) => handleDayKeyDown(event, index)}
                          ref={(element) => {
                            buttons.current[index] = element;
                          }}
                          role="gridcell"
                          style={{
                            gridColumnStart: Math.floor((firstWeekday + index) / 7) + 1,
                            gridRowStart: ((firstWeekday + index) % 7) + 1,
                          }}
                          type="button"
                        >
                          <span
                            aria-hidden="true"
                            className={`size-4 rounded-[var(--radius-sm)] transition-transform motion-reduce:transition-none sm:size-5 ${intensityClass(day)} ${isToday ? "ring-2 ring-[var(--color-accent)] ring-offset-1 ring-offset-[var(--color-surface)]" : ""}`}
                          />
                          <span className="sr-only">{dayLabel(day)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-6 text-sm text-[var(--color-text-secondary)]">
              No practice activity in this range.
            </p>
          )}
          <div
            className="mt-5 flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)]"
            aria-label="Practice intensity legend"
          >
            <span>Less</span>
            {[
              ["None", "bg-[var(--color-heatmap-empty)]"],
              ["1–29 minutes", "bg-[var(--color-heatmap-light)]"],
              ["30–59 minutes", "bg-[var(--color-heatmap-medium)]"],
              ["60–119 minutes", "bg-[var(--color-heatmap-heavy)]"],
              [
                "120+ minutes",
                "bg-[var(--color-heatmap-heavy)] ring-2 ring-inset ring-[var(--color-text-primary)]",
              ],
            ].map(([label, classes]) => (
              <span className="flex items-center gap-1" key={label}>
                <i aria-hidden="true" className={`size-4 rounded-[var(--radius-sm)] ${classes}`} />
                <span className="sr-only">{label}</span>
              </span>
            ))}
            <span>More</span>
            <span className="ml-2">Today is included; future dates are muted.</span>
          </div>
          {openDay ? (
            <div
              aria-live="polite"
              className="mt-4 max-w-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-3 text-sm"
              role="status"
            >
              {detailsFor(openDay)}
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
