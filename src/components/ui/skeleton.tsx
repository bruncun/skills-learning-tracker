import type { HTMLAttributes } from "react";

type SkeletonProperties = Readonly<HTMLAttributes<HTMLDivElement>>;

export function Skeleton({ className = "", ...properties }: SkeletonProperties) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading"
      className={`animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-tertiary)] ${className}`}
      role="status"
      {...properties}
    />
  );
}
