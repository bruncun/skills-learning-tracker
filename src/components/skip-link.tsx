"use client";

import { focusMain } from "@/lib/focus";

/** The first stop for the Tab key on every page. Moves focus itself, so the address and the back button stay as they were. */
export function SkipLink() {
  return (
    <a
      href="#main"
      onClick={(event) => {
        event.preventDefault();
        focusMain();
      }}
      className="btn btn-primary fixed top-2 left-2 z-50 not-focus:sr-only"
    >
      Skip to main content
    </a>
  );
}
