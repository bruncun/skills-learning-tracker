// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { DELETE, PATCH, POST } from "@/app/api/practice/[table]/route";
import { GET } from "@/app/api/practice/route";
import { type Practice, type Session, useTracker } from "./data";

type Request = { table: string; method: string; row?: { id: string } };

// What the database does with a change. Tests make it slow, or make it refuse.
const respond = vi.fn<(request: Request) => Promise<Response>>();

vi.mock("next/server", async (original) => ({ ...(await original<object>()), connection: async () => {} }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "app.test" }),
  cookies: async () => ({ set: () => {} }),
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

const answer = async ({ table, method, row }: Request) => {
  const rows: { id: string }[] = table === "skills" ? skills : stored;
  if (method === "POST") rows.unshift({ ...row!, ...{ created_at: "2026-03-19T10:00:00Z" } });
  if (method === "DELETE") rows.length = 0;
  return new Response(null, { status: 201 });
};

// Neon, as our server sees it.
const neon = async (url: string, init?: RequestInit) => {
  const { pathname, searchParams: query } = new URL(url);
  if (pathname.endsWith("/get-session")) {
    return Response.json(signedIn ? { user: { name: "Ada" }, session: { token: "opaque" } } : null, { headers: { "set-auth-jwt": "jwt" } });
  }
  if (init?.method && init.method !== "GET") {
    const row = init.body ? JSON.parse(init.body as string) : undefined;
    return respond({ table: pathname.split("/").at(-1)!, method: init.method, row });
  }
  if (pathname.endsWith("/skills")) return Response.json(skills);
  if (pathname.endsWith("/preferences")) return new Response("missing", { status: 404 });
  const from = Number(query.get("offset"));
  return Response.json(stored.slice(from, from + Number(query.get("limit"))));
};
// The browser's own requests go through the real routes.
const read = vi.fn(GET);
const browser = async (path: string, init?: RequestInit) => {
  if (offline) throw new TypeError("Failed to fetch");
  const { pathname } = new URL(path, "https://app.test");
  if (pathname === "/api/practice") return read();
  const change = { POST, PATCH, DELETE }[init!.method as "POST"];
  return change(new NextRequest(`https://app.test${path}`, init as never), { params: Promise.resolve({ table: pathname.split("/").at(-1)! }) });
};

beforeEach(() => {
  stored = [session("old")];
  skills = [guitar];
  offline = false;
  signedIn = true;
  respond.mockReset().mockImplementation(answer);
  read.mockClear();
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => (url.startsWith("/") ? browser(url, init) : neon(url, init)));
});
afterEach(cleanup);

const open = (first: Practice | null) => renderHook(() => useTracker(first)).result;
/** As the page arrives, with what the server read. */
const loaded = () => open({ name: "Ada", skills: [guitar], sessions: [...stored], theme: null });
/** Runs it, then lets every request it caused finish. */
const settle = (run: () => unknown) => act(async () => (run(), await new Promise((done) => setTimeout(done, 20))));
const ids = (sessions: Session[]) => sessions.map((s) => s.id);
const refocus = () => settle(() => window.dispatchEvent(new Event("focus")));

describe("useTracker", () => {
  it("shows what came with the page without asking again", async () => {
    const tracker = loaded();
    expect(tracker.current.status).toBe("ready");
    expect(ids(tracker.current.sessions)).toEqual(["old"]);
    await settle(() => {});
    expect(read).not.toHaveBeenCalled();
  });

  it("puts what was logged in the demo into a new account first", async () => {
    sessionStorage.setItem("skilltrack:guest-claim", JSON.stringify({ skills: [], sessions: [session("demo")] }));
    respond.mockImplementation(async ({ table, row }) => {
      if (table === "sessions") stored.unshift(...(row as unknown as Session[]));
      return new Response(null, { status: 201 });
    });
    const tracker = open({ name: "Ada", skills: [], sessions: [], theme: null });
    expect(tracker.current.status).toBe("loading");
    await settle(() => {});
    expect(ids(tracker.current.sessions)).toEqual(["demo", "old"]);
    expect(sessionStorage.getItem("skilltrack:guest-claim")).toBeNull();
  });

  it("reads every page of a long history", async () => {
    stored = Array.from({ length: 2500 }, (_, i) => session(`s${i}`));
    const tracker = open(null);
    await settle(() => tracker.current.reload());
    expect(tracker.current.sessions).toHaveLength(2500);
  });

  it("reports being signed out, which is not a failure", async () => {
    const tracker = loaded();
    signedIn = false;
    await refocus();
    expect(tracker.current.status).toBe("signed-out");
  });

  it("says so when the server couldn't read anything, and recovers on retry", async () => {
    const tracker = open(null);
    expect(tracker.current.status).toBe("failed");
    await settle(() => tracker.current.reload());
    expect(tracker.current.status).toBe("ready");
  });

  it("keeps what is on screen when a later refresh fails", async () => {
    const tracker = loaded();
    offline = true;
    await refocus();
    expect(tracker.current.status).toBe("ready");
    expect(ids(tracker.current.sessions)).toEqual(["old"]);
  });

  it("shows every kind of change before the database answers", async () => {
    const tracker = loaded();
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
    const tracker = loaded();
    let finish = () => {};
    respond.mockImplementationOnce((request) => new Promise((resolve) => (finish = () => resolve(answer(request)))));
    act(() => tracker.current.saveSkill({ ...guitar, name: "Piano" }));
    const piano = tracker.current.skills.find((s) => s.name === "Piano")!;
    act(() => void tracker.current.saveSession({ ...input, skill_id: piano.id }));
    await settle(() => {});
    const writes = () => respond.mock.calls.map(([r]) => r).filter((r) => r.method === "POST").map((r) => r.table);
    expect(writes()).toEqual(["skills"]);
    await settle(() => finish());
    expect(writes()).toEqual(["skills", "sessions"]);
    expect(skills[0].id).toBe(piano.id);
  });

  it("takes back a change that fails, and saves it once on a second try", async () => {
    const tracker = loaded();
    const settled = vi.fn();
    offline = true;
    await settle(() => void tracker.current.saveSession(input).then(settled));
    expect(ids(tracker.current.sessions)).toEqual(["old"]);
    expect(tracker.current.unsaved?.message).toBe("Couldn't save your session.");
    expect(settled).not.toHaveBeenCalled();

    offline = false;
    await settle(() => tracker.current.unsaved!.retry());
    expect(tracker.current.unsaved).toBeNull();
    expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]);
    expect(settled).toHaveBeenCalledOnce();
    const sent = respond.mock.calls.map(([r]) => r).filter((r) => r.method === "POST").map((r) => r.row!.id);
    expect(new Set(sent).size).toBe(1); // the same id both times, so it can't be added twice
  });

  it("collects several failures, and lets go of them when discarded", async () => {
    const tracker = loaded();
    const settled = vi.fn();
    offline = true;
    await settle(() => {
      void tracker.current.saveSession(input).then(settled);
      tracker.current.deleteSkill("guitar");
    });
    expect(tracker.current.unsaved?.message).toBe("Couldn't save 2 changes.");
    expect(tracker.current.skills).toHaveLength(1); // the deleted skill is back
    await settle(() => tracker.current.unsaved!.discard());
    expect(tracker.current.unsaved).toBeNull();
    expect(settled).toHaveBeenCalledOnce();
  });

  it("offers another try when the database refuses", async () => {
    const tracker = loaded();
    respond.mockResolvedValueOnce(Response.json({ message: "check constraint" }, { status: 400 }));
    await settle(() => tracker.current.saveSkill({ ...guitar, name: "" }));
    expect(tracker.current.unsaved?.message).toBe("Couldn't save your skill.");
  });

  it("keeps a saved change on screen when only the refresh after it fails", async () => {
    const tracker = loaded();
    respond.mockImplementationOnce(async (request) => {
      const result = await answer(request);
      offline = true;
      return result;
    });
    await settle(() => void tracker.current.saveSession(input));
    expect(tracker.current.unsaved).toBeNull();
    expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]);
  });

  it("isn't undone by a slow refresh that started before it", async () => {
    const tracker = loaded();
    const before = [...stored];
    let finish = () => {};
    read.mockImplementationOnce(
      () => new Promise((resolve) => (finish = () => resolve(Response.json({ name: "Ada", skills: [guitar], sessions: before, theme: null })))),
    );
    await refocus();
    act(() => void tracker.current.saveSession(input));
    await settle(() => finish());
    expect(tracker.current.sessions).toHaveLength(2);
  });
});
