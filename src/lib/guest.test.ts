// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { toDay } from "./dates";
import { useGuestTracker } from "./guest";

const today = toDay(new Date());
const open = () => renderHook(() => useGuestTracker({ today, changedDemo: false })).result;
const input = { skill_id: "skill-1", duration_minutes: 25, practiced_on: today, notes: null };

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

describe("useGuestTracker", () => {
  it("keeps changes across a reload", async () => {
    const tracker = open();
    await act(async () => void (await tracker.current.saveSession(input)));
    cleanup();
    expect(open().current.sessions).toHaveLength(48);
  });

  it("starts over the next day", async () => {
    const tracker = open();
    await act(async () => void (await tracker.current.saveSession(input)));
    const saved = JSON.parse(sessionStorage.getItem("skilltrack:guest")!);
    sessionStorage.setItem("skilltrack:guest", JSON.stringify({ ...saved, savedOn: "2026-01-01" }));
    cleanup();
    expect(open().current.sessions).toHaveLength(47);
  });

  it("edits in place, and deletes a skill with its sessions", async () => {
    const tracker = open();
    const { id } = tracker.current.sessions[0];
    await act(async () => void (await tracker.current.saveSession({ ...input, notes: "Edited" }, id)));
    expect(tracker.current.sessions.find((s) => s.id === id)?.notes).toBe("Edited");
    expect(tracker.current.sessions).toHaveLength(47);
    await act(async () => void (await tracker.current.deleteSkill("skill-1")));
    expect(tracker.current.skills).toHaveLength(5);
    expect(tracker.current.sessions.some((s) => s.skill_id === "skill-1")).toBe(false);
  });
});
