"use client";

import { useEffect, useEffectEvent } from "react";

export type FocusTarget = Pick<HTMLElement, "focus">;

export function focusInvalidControl(getFocusTarget: () => FocusTarget | null | undefined) {
  getFocusTarget()?.focus();
}

/** Moves focus after a feature-owned validation state update. */
export function useFocusInvalidControl(
  validationState: unknown,
  getFocusTarget: () => FocusTarget | null | undefined,
) {
  const getCurrentFocusTarget = useEffectEvent(getFocusTarget);

  useEffect(() => {
    focusInvalidControl(getCurrentFocusTarget);
  }, [validationState]);
}
