import { describe, expect, it, vi } from "vitest";

vi.mock("react", async (importOriginal) => {
  const react = await importOriginal<typeof import("react")>();

  return {
    ...react,
    useEffect: (effect: () => void) => effect(),
    useEffectEvent: <Callback extends (...args: never[]) => unknown>(callback: Callback) =>
      callback,
  };
});

import { useFocusInvalidControl } from "./use-focus-invalid-control";

describe("useFocusInvalidControl", () => {
  it("does nothing when the feature provides no invalid control", () => {
    expect(() => useFocusInvalidControl("invalid", () => null)).not.toThrow();
  });

  it("focuses a standard field target", () => {
    const focus = vi.fn();

    useFocusInvalidControl("invalid", () => ({ focus }));

    expect(focus).toHaveBeenCalledOnce();
  });

  it("focuses a custom-control target", () => {
    const focus = vi.fn();
    const colorControl = { focus };

    useFocusInvalidControl("invalid", () => colorControl);

    expect(focus).toHaveBeenCalledOnce();
  });
});
