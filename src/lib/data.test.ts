// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/practice/route";
import { type Session, useTracker } from "./data";

type Result = { data: unknown[] | null; error: unknown };
type Request = { table: string; action: string; row?: { id: string } };

// Stands in for the database client: every request ends up in `respond`.
const { respond } = vi.hoisted(() => ({ respond: vi.fn<(request: Request) => Promise<Result>>() }));

vi.mock("./neon", () => ({
  neon: {
    from(table: string) {
      const request: Request = { table, action: "select" };
      const query = {
        eq: () => query,
        upsert: (row: { id: string }) => ((request.action = "upsert"), (request.row = row), query),
        update: () => ((request.action = "update"), query),
        delete: () => ((request.action = "delete"), query),
        then: (resolve: (result: Result) => unknown, reject: (reason: unknown) => unknown) =>
          respond(request).then(resolve, reject),
      };
      return query;
    },
  },
}));

const guitar = { id: "guitar", name: "Guitar", color: "#059669", goal_type: null, goal_hours: null, created_at: "2026-01-01" };
const session = (id: string): Session => ({
  id,
  skill_id: "guitar",
  duration_minutes: 30,
  practiced_on: "2026-03-18",
  notes: null,
  created_at: "2026-03-18T10:00:00Z",
});
const input = { skill_id: "guitar", duration_minutes: 45, practiced_on: "2026-03-19", notes: "Scales" };

let stored: Session[];
let skills: { id: string }[];
let offline: boolean;
let signedIn: boolean;

const answer = async ({ table, action, row }: Request): Promise<Result> => {
  if (offline) throw new TypeError("Failed to fetch");
  const rows: { id: string }[] = table === "skills" ? skills : stored;
  if (action === "upsert") rows.unshift({ ...row!, ...{ created_at: "2026-03-19T10:00:00Z" } });
  if (action === "delete") rows.length = 0;
  return { data: null, error: null };
};

// Neon, as the server's route sees it.
const neon = async (url: string) => {
  if (offline) throw new TypeError("fetch failed");
  const { pathname, searchParams: query } = new URL(url);
  if (pathname.endsWith("/get-session")) {
    return Response.json(signedIn ? { user: { name: "Ada" }, session: { token: "opaque" } } : null, { headers: { "set-auth-jwt": "jwt" } });
  }
  if (pathname.endsWith("/skills")) return Response.json(skills);
  if (pathname.endsWith("/preferences")) return new Response("missing", { status: 404 });
  const from = Number(query.get("offset"));
  return Response.json(stored.slice(from, from + Number(query.get("limit"))));
};
// The browser's own requests go through the real route.
const read = vi.fn(async () => {
  if (offline) throw new TypeError("Failed to fetch");
  return GET(new NextRequest("https://app.test/api/practice"));
});

beforeEach(() => {
  stored = [session("old")];
  skills = [guitar];
  offline = false;
  signedIn = true;
  respond.mockReset().mockImplementation(answer);
  read.mockClear();
  vi.stubGlobal("fetch", (url: string) => (url.startsWith("/") ? read() : neon(url)));
});
afterEach(cleanup);

async function loaded() {
  const { result } = renderHook(() => useTracker());
  await waitFor(() => expect(result.current.status).toBe("ready"));
  return result;
}
const ids = (sessions: Session[]) => sessions.map((s) => s.id);
const refocus = () => act(async () => void window.dispatchEvent(new Event("focus")));

describe("useTracker", () => {
  it("reads every page of a long history", async () => {
    stored = Array.from({ length: 2500 }, (_, i) => session(`s${i}`));
    expect((await loaded()).current.sessions).toHaveLength(2500);
  });

  it("reports being signed out, which is not a failure", async () => {
    signedIn = false;
    const { result } = renderHook(() => useTracker());
    await waitFor(() => expect(result.current.status).toBe("signed-out"));
  });

  it("says so when the first load fails, and recovers on retry", async () => {
    offline = true;
    const { result } = renderHook(() => useTracker());
    await waitFor(() => expect(result.current.status).toBe("failed"));
    offline = false;
    await act(async () => result.current.reload());
    expect(result.current.status).toBe("ready");
  });

  it("keeps what is on screen when a later refresh fails", async () => {
    const tracker = await loaded();
    offline = true;
    await refocus();
    expect(tracker.current.status).toBe("ready");
    expect(ids(tracker.current.sessions)).toEqual(["old"]);
  });

  it("shows every kind of change before the database answers", async () => {
    const tracker = await loaded();
    respond.mockImplementation(() => new Promise(() => {}));
    act(() => void tracker.current.saveSession(input));
    expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]);
    act(() => void tracker.current.saveSession({ ...input, notes: "Edited" }, "old"));
    expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", "Edited"]);
    act(() => tracker.current.deleteSession("old"));
    expect(tracker.current.sessions).toHaveLength(1);
    act(() => tracker.current.saveSkill({ ...guitar, name: "Bass" }, "guitar"));
    act(() => tracker.current.saveSkill({ ...guitar, name: "Piano" }));
    expect(tracker.current.skills.map((s) => s.name)).toEqual(["Bass", "Piano"]);
    act(() => tracker.current.deleteSkill("guitar"));
    expect(tracker.current.skills.map((s) => s.name)).toEqual(["Piano"]);
    expect(tracker.current.sessions).toEqual([]);
  });

  it("sends changes in order, so a session can be logged on a skill still being added", async () => {
    const tracker = await loaded();
    let finish = () => {};
    respond.mockImplementationOnce((request) => new Promise((resolve) => (finish = () => resolve(answer(request)))));
    act(() => tracker.current.saveSkill({ ...guitar, name: "Piano" }));
    const piano = tracker.current.skills.find((s) => s.name === "Piano")!;
    act(() => void tracker.current.saveSession({ ...input, skill_id: piano.id }));
    await act(async () => {});
    const writes = () => respond.mock.calls.map(([r]) => r).filter((r) => r.action === "upsert").map((r) => r.table);
    expect(writes()).toEqual(["skills"]);
    await act(async () => finish());
    expect(writes()).toEqual(["skills", "sessions"]);
    expect(skills[0].id).toBe(piano.id);
  });

  it("takes back a change that fails, and saves it once on a second try", async () => {
    const tracker = await loaded();
    const settled = vi.fn();
    offline = true;
    await act(async () => void tracker.current.saveSession(input).then(settled));
    expect(ids(tracker.current.sessions)).toEqual(["old"]);
    expect(tracker.current.unsaved?.message).toBe("Couldn't save your session.");
    expect(settled).not.toHaveBeenCalled();

    offline = false;
    await act(async () => tracker.current.unsaved!.retry());
    expect(tracker.current.unsaved).toBeNull();
    expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]);
    expect(settled).toHaveBeenCalledOnce();
    const sent = respond.mock.calls.map(([r]) => r).filter((r) => r.action === "upsert").map((r) => r.row!.id);
    expect(new Set(sent).size).toBe(1); // the same id both times, so it can't be added twice
  });

  it("collects several failures, and lets go of them when discarded", async () => {
    const tracker = await loaded();
    const settled = vi.fn();
    offline = true;
    await act(async () => {
      void tracker.current.saveSession(input).then(settled);
      tracker.current.deleteSkill("guitar");
    });
    expect(tracker.current.unsaved?.message).toBe("Couldn't save 2 changes.");
    expect(tracker.current.skills).toHaveLength(1); // the deleted skill is back
    await act(async () => tracker.current.unsaved!.discard());
    expect(tracker.current.unsaved).toBeNull();
    expect(settled).toHaveBeenCalledOnce();
  });

  it("offers another try when the database refuses", async () => {
    const tracker = await loaded();
    respond.mockResolvedValueOnce({ data: null, error: { message: "check constraint" } });
    await act(async () => tracker.current.saveSkill({ ...guitar, name: "" }));
    expect(tracker.current.unsaved?.message).toBe("Couldn't save your skill.");
  });

  it("keeps a saved change on screen when only the refresh after it fails", async () => {
    const tracker = await loaded();
    respond.mockImplementationOnce(async (request) => {
      const result = await answer(request);
      offline = true;
      return result;
    });
    await act(async () => void tracker.current.saveSession(input));
    expect(tracker.current.unsaved).toBeNull();
    expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]);
  });

  it("isn't undone by a slow refresh that started before it", async () => {
    const tracker = await loaded();
    const before = [...stored];
    let finish = () => {};
    read.mockImplementationOnce(
      () => new Promise((resolve) => (finish = () => resolve(Response.json({ name: "Ada", skills: [guitar], sessions: before, theme: null })))),
    );
    await refocus();
    act(() => void tracker.current.saveSession(input));
    await act(async () => finish());
    expect(tracker.current.sessions).toHaveLength(2);
  });
});
