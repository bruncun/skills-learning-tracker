// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/practice/route";
import { type Session, useTracker } from "./data";

type Result = { data: unknown[] | null; error: unknown };
type Request = { table: string; action: string };

// Stands in for the database client: every request ends up in `respond`.
const { respond } = vi.hoisted(() => ({ respond: vi.fn<(request: Request) => Promise<Result>>() }));

vi.mock("./neon", () => ({
  neon: {
    from(table: string) {
      const request: Request = { table, action: "select" };
      const query = {
        eq: () => query,
        insert: () => ((request.action = "insert"), query),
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
let offline: boolean;
let signedIn: boolean;

const answer = async ({ action }: Request): Promise<Result> => {
  if (offline) throw new TypeError("Failed to fetch");
  if (action === "insert") stored = [{ ...input, id: "new", created_at: "2026-03-19T10:00:00Z" }, ...stored];
  return { data: null, error: null };
};

// Neon, as the server's route sees it.
const neon = async (url: string) => {
  if (offline) throw new TypeError("fetch failed");
  const { pathname, searchParams: query } = new URL(url);
  if (pathname.endsWith("/get-session")) {
    return Response.json(signedIn ? { user: { name: "Ada" }, session: { token: "opaque" } } : null, { headers: { "set-auth-jwt": "jwt" } });
  }
  if (pathname.endsWith("/skills")) return Response.json([guitar]);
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

  it("shows a new session before the database answers", async () => {
    const tracker = await loaded();
    let finish = () => {};
    respond.mockImplementationOnce((request) => new Promise((resolve) => (finish = () => resolve(answer(request)))));
    let saved: Promise<boolean>;
    act(() => void (saved = tracker.current.saveSession(input)));
    await waitFor(() => expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]));
    await act(async () => {
      finish();
      expect(await saved).toBe(true);
    });
    expect(ids(tracker.current.sessions)).toEqual(["new", "old"]);
  });

  it("takes the session back and reports it when saving fails offline", async () => {
    const tracker = await loaded();
    offline = true;
    await act(async () => expect(await tracker.current.saveSession(input)).toBe(false));
    expect(tracker.current.status).toBe("ready");
    expect(ids(tracker.current.sessions)).toEqual(["old"]);
    expect(tracker.current.error).toMatch(/^Couldn't save your session\./);
  });

  it("reports a write the database refuses", async () => {
    const tracker = await loaded();
    respond.mockResolvedValueOnce({ data: null, error: { message: "check constraint" } });
    await act(async () => expect(await tracker.current.saveSkill({ ...guitar, name: "" })).toBe(false));
    expect(tracker.current.error).toMatch(/^Couldn't save your skill\./);
  });

  it("says a change was saved when only the refresh after it fails", async () => {
    const tracker = await loaded();
    respond.mockImplementationOnce(async (request) => {
      const result = await answer(request);
      offline = true;
      return result;
    });
    await act(async () => expect(await tracker.current.saveSession(input)).toBe(true));
    expect(tracker.current.error).toMatch(/was saved/);
  });

  it("ignores a slow refresh that started before a save", async () => {
    const tracker = await loaded();
    const before = [...stored];
    let finish = () => {};
    read.mockImplementationOnce(
      () => new Promise((resolve) => (finish = () => resolve(Response.json({ name: "Ada", skills: [guitar], sessions: before, theme: null })))),
    );
    await refocus();
    await act(async () => void (await tracker.current.saveSession(input)));
    await act(async () => finish());
    expect(ids(tracker.current.sessions)).toEqual(["new", "old"]);
  });
});
