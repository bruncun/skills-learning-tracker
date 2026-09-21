"use client";

import { useEffect, useId } from "react";
import type { ReactNode } from "react";

import { Button } from "./button";

export function OptionalFieldGroup({
  children,
  error,
  expanded,
  label,
  onExpandedChange,
}: Readonly<{
  children: ReactNode;
  error?: string;
  expanded: boolean;
  label: string;
  onExpandedChange: (expanded: boolean) => void;
}>) {
  const id = useId();
  useEffect(() => {
    if (error) onExpandedChange(true);
  }, [error, onExpandedChange]);
  return (
    <div>
      <Button
        aria-controls={id}
        aria-expanded={expanded}
        className="justify-start"
        size="compact"
        type="button"
        variant="secondary"
        onClick={() => onExpandedChange(!expanded)}
      >
        {expanded ? `Hide ${label}` : `Add ${label}`}
      </Button>
      {expanded ? (
        <div className="mt-3" id={id}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
