// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { DELETE, PATCH, POST } from "@/app/api/practice/[table]/route";
import { GET } from "@/app/api/practice/route";
import { type Practice, type Session, useTracker } from "./data";
import { parseTimer, setTimer } from "./timer";

type Request = { table: string; method: string; row?: { id: string } };

// What the database does with a change. Tests make it slow, or make it refuse.
const respond = vi.fn<(request: Request) => Promise<Response>>();

vi.mock("next/server", async (original) => ({ ...(await original<object>()), connection: async () => {}, after: () => {} }));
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

const timer = { skillId: "guitar", day: "2026-03-19", banked: 2_700_000, since: null };
const storedTimer = () => parseTimer(localStorage.getItem("skilltrack:timer"));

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
    return Response.json(signedIn ? { user: { id: "ada", name: "Ada" }, session: { token: "opaque" } } : null, { headers: { "set-auth-jwt": "jwt" } });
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
  const { signal, ...rest } = init ?? {};
  const tooLong = new Promise<never>((_, reject) => signal?.addEventListener("abort", () => reject(signal.reason as Error)));
  return Promise.race([route(path, rest), tooLong]);
};
const route = async (path: string, init: RequestInit) => {
  const { pathname } = new URL(path, "https://app.test");
  if (pathname === "/api/practice") return read();
  const change = { POST, PATCH, DELETE }[init.method as "POST"];
  return change(new NextRequest(`https://app.test${path}`, init as never), { params: Promise.resolve({ table: pathname.split("/").at(-1)! }) });
};

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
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
const loaded = () => open({ id: "ada", name: "Ada", skills: [guitar], sessions: [...stored], theme: null });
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
    const tracker = open({ id: "ada", name: "Ada", skills: [], sessions: [], theme: null });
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
    act(() => tracker.current.saveSession(input));
    expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]);
    act(() => tracker.current.saveSession({ ...input, notes: "Edited" }, "old"));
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
    act(() => tracker.current.saveSession({ ...input, skill_id: piano.id }));
    await settle(() => {});
    const writes = () => respond.mock.calls.map(([r]) => r).filter((r) => r.method === "POST").map((r) => r.table);
    expect(writes()).toEqual(["skills"]);
    await settle(() => finish());
    expect(writes()).toEqual(["skills", "sessions"]);
    expect(skills[0].id).toBe(piano.id);
  });

  it("takes back a change that fails, and saves it once on a second try", async () => {
    const tracker = loaded();
    setTimer(timer);
    offline = true;
    await settle(() => tracker.current.saveSession(input, undefined, timer));
    expect(ids(tracker.current.sessions)).toEqual(["old"]);
    expect(tracker.current.unsaved?.message).toBe("Couldn't save your session.");
    expect([tracker.current.finishing, storedTimer()]).toEqual([[timer], timer]); // a closed tab would bring it back

    offline = false;
    await settle(() => tracker.current.unsaved!.retry());
    expect(tracker.current.unsaved).toBeNull();
    expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]);
    expect([tracker.current.finishing, storedTimer()]).toEqual([[], null]);
    const sent = respond.mock.calls.map(([r]) => r).filter((r) => r.method === "POST").map((r) => r.row!.id);
    expect(new Set(sent).size).toBe(1); // the same id both times, so it can't be added twice
  });

  it("collects several failures, and lets go of them when discarded", async () => {
    const tracker = loaded();
    setTimer(timer);
    offline = true;
    await settle(() => {
      tracker.current.saveSession({ ...input, skill_id: "piano" }, undefined, timer);
      tracker.current.deleteSkill("guitar");
    });
    expect(tracker.current.unsaved?.message).toBe("Couldn't save 2 changes.");
    expect(tracker.current.skills).toHaveLength(1); // the deleted skill is back
    await settle(() => tracker.current.unsaved!.discard());
    expect(tracker.current.unsaved).toBeNull();
    expect(storedTimer()).toBeNull();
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
    await settle(() => tracker.current.saveSession(input));
    expect(tracker.current.unsaved).toBeNull();
    expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]);
  });

  it("isn't undone by a slow refresh that started before it", async () => {
    const tracker = loaded();
    const before = [...stored];
    let finish = () => {};
    read.mockImplementationOnce(
      () => new Promise((resolve) => (finish = () => resolve(Response.json({ id: "ada", name: "Ada", skills: [guitar], sessions: before, theme: null })))),
    );
    await refocus();
    act(() => tracker.current.saveSession(input));
    await settle(() => finish());
    expect(tracker.current.sessions).toHaveLength(2);
  });

  describe("when an older change failed", () => {
    const names = () => respond.mock.calls.map(([r]) => (r.row as { name?: string })?.name);
    const edit = (name: string) => ({ ...guitar, name });

    it("doesn't bring it back over a newer one", async () => {
      const tracker = loaded();
      offline = true;
      await settle(() => tracker.current.saveSkill(edit("Older"), "guitar"));
      offline = false;
      await settle(() => tracker.current.saveSkill(edit("Newer"), "guitar"));
      expect(tracker.current.unsaved).toBeNull();
      expect(names()).toEqual(["Newer"]);
    });

    it("doesn't when the newer one was made before it failed", async () => {
      const tracker = loaded();
      respond.mockImplementationOnce(async () => new Response("{}", { status: 503 }));
      await settle(() => {
        tracker.current.saveSkill(edit("Older"), "guitar");
        tracker.current.saveSkill(edit("Newer"), "guitar");
      });
      expect(tracker.current.unsaved).toBeNull();
      expect(names()).toEqual(["Older", "Newer"]);
    });

    it("still adds a new skill when adding it failed but editing it didn't", async () => {
      const tracker = loaded();
      respond.mockImplementationOnce(async () => new Response("{}", { status: 503 }));
      act(() => tracker.current.saveSkill(edit("Pino")));
      const { id } = tracker.current.skills[1];
      await settle(() => tracker.current.saveSkill(edit("Piano"), id));
      expect(respond.mock.calls.map(([r]) => [r.method, r.row!.id])).toEqual([["POST", id], ["POST", id]]);
      expect(tracker.current.skills.map((s) => s.name)).toContain("Piano");
    });

    it("lets go of a deleted skill's sessions", async () => {
      const tracker = loaded();
      offline = true;
      await settle(() => tracker.current.saveSession(input));
      offline = false;
      await settle(() => tracker.current.deleteSkill("guitar"));
      expect(tracker.current.unsaved).toBeNull();
    });
  });

  describe("after a reload or signing in again", () => {
    /** Logs a session once the sign-in has expired, then opens the page anew as someone. */
    async function comeBack(as: string) {
      const before = loaded();
      signedIn = false;
      await settle(() => before.current.saveSession(input, undefined, timer));
      expect(before.current.status).toBe("signed-out");
      cleanup();
      signedIn = true;
      const after = open({ id: as, name: "", skills: [guitar], sessions: [...stored], theme: null });
      return after;
    }

    it("saves what was logged after the sign-in expired, once", async () => {
      setTimer(timer);
      const tracker = await comeBack("ada");
      expect(tracker.current.sessions.map((s) => s.notes)).toEqual(["Scales", null]); // from the first paint
      await settle(() => {});
      expect(respond).toHaveBeenCalledOnce();
      expect(storedTimer()).toBeNull();
      cleanup();
      loaded();
      await settle(() => {});
      expect(respond).toHaveBeenCalledOnce();
    });

    it("never gives it to someone else", async () => {
      const tracker = await comeBack("ben");
      await settle(() => {});
      expect(ids(tracker.current.sessions)).toEqual(["old"]);
      expect(respond).not.toHaveBeenCalled();
      expect(sessionStorage.getItem("skilltrack:unsaved")).toBeNull();
    });

    it("lets go of what was discarded", async () => {
      const before = loaded();
      offline = true;
      await settle(() => before.current.saveSession(input));
      act(() => before.current.unsaved!.discard());
      cleanup();
      offline = false;
      loaded();
      await settle(() => {});
      expect(respond).not.toHaveBeenCalled();
    });
  });

  it("gives up on a save that never gets an answer, and goes on with the next", async () => {
    const limits: AbortController[] = [];
    vi.spyOn(AbortSignal, "timeout").mockImplementation(() => {
      limits.push(new AbortController());
      return limits.at(-1)!.signal;
    });
    const tracker = loaded();
    respond.mockImplementationOnce(() => new Promise(() => {}));
    await settle(() => {
      tracker.current.saveSession(input);
      tracker.current.saveSkill({ ...guitar, name: "Piano" });
    });
    expect(respond).toHaveBeenCalledOnce();
    await settle(() => limits[0].abort(new DOMException("took too long", "TimeoutError")));
    expect(tracker.current.unsaved?.message).toBe("Couldn't save your session.");
    expect(respond).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });
});
