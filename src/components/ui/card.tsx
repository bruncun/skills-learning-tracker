import type { HTMLAttributes } from "react";

type CardProperties = Readonly<
  HTMLAttributes<HTMLElement> & { as?: "article" | "div" | "section" }
>;

export function Card({ as: Element = "div", className = "", ...properties }: CardProperties) {
  return (
    <Element
      className={`rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-sm)] ${className}`}
      {...properties}
    />
  );
}
