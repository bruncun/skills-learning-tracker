"use client";

import { useEffect, useState } from "react";
import { CircleAlert, CircleDashed, CircleX, Flame, type LucideIcon } from "lucide-react";

import type { StreakMetrics, StreakStatus } from "./domain";

const statusContent: Record<
  StreakStatus,
  { icon: LucideIcon; label: string; message: string; tone: string }
> = {
  active: {
    icon: Flame,
    label: "Active today",
    message: "Active today",
    tone: "text-amber-800 dark:text-amber-300",
  },
  "at-risk": {
    icon: CircleAlert,
    label: "At risk",
    message: "Practice today to continue",
    tone: "text-amber-700 dark:text-amber-300",
  },
  broken: {
    icon: CircleX,
    label: "Broken streak",
    message: "Start a new streak today",
    tone: "text-[var(--color-text-secondary)]",
  },
  none: {
    icon: CircleDashed,
    label: "No streak yet",
    message: "No streak yet",
    tone: "text-[var(--color-text-secondary)]",
  },
};

type Props = {
  celebrate?: boolean;
  compact?: boolean;
  metrics: StreakMetrics;
  name: string;
};

/** A textual and icon-based streak status for dashboard and skill surfaces. */
export function StreakSummary({
  celebrate = false,
  compact = false,
  metrics,
  name,
}: Readonly<Props>) {
  const [announced, setAnnounced] = useState(false);
  const content = statusContent[metrics.status];
  const StatusIcon = content.icon;

  useEffect(() => {
    if (celebrate) setAnnounced(true);
  }, [celebrate]);

  return (
    <div
      className={
        compact
          ? "grid gap-1"
          : "rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm"
      }
    >
      <p aria-atomic="true" aria-live="polite" className="sr-only">
        {announced ? `${name} streak extended to ${metrics.currentDays} days.` : ""}
      </p>
      <div className="flex items-center gap-2">
        <StatusIcon
          aria-hidden="true"
          className={`${content.tone} ${celebrate ? "motion-safe:animate-pulse" : ""}`}
          size={20}
          strokeWidth={2.25}
        />
        <p className={`m-0 text-sm font-medium ${content.tone}`}>{content.message}</p>
      </div>
      <dl className={compact ? "grid grid-cols-2 gap-2" : "mt-4 grid grid-cols-2 gap-4"}>
        <div>
          <dt className="text-xs text-[var(--color-text-secondary)]">
            <span className="sr-only">Current {name} streak</span>
            <span aria-hidden="true">Current streak</span>
          </dt>
          <dd
            className={`m-0 font-bold ${compact ? "text-base" : "text-3xl"} ${celebrate ? "motion-safe:animate-pulse" : ""}`}
          >
            {metrics.currentDays} {metrics.currentDays === 1 ? "day" : "days"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--color-text-secondary)]">
            <span className="sr-only">Longest {name} streak</span>
            <span aria-hidden="true">Longest streak</span>
          </dt>
          <dd className="m-0 text-sm font-medium text-[var(--color-text-secondary)]">
            {metrics.longestDays} {metrics.longestDays === 1 ? "day" : "days"}
          </dd>
        </div>
      </dl>
    </div>
  );
}
