import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/summary/route";
import { addDays, toDay } from "./dates";
import { describePractice } from "./summary";

const today = toDay(new Date());
const skills = [{ id: "a", name: "Guitar", color: "#059669", goal_type: null, goal_hours: null, created_at: "" }];
const session = (daysAgo: number, notes: string | null = null) => ({ id: String(daysAgo), skill_id: "a", duration_minutes: 30, practiced_on: addDays(today, -daysAgo), notes, created_at: "" });

describe("describePractice", () => {
  it("covers four weeks, with shortened notes on one line", () => {
    const lines = describePractice({ skills, sessions: [session(0, "Scales\n\nslowly"), session(27, "x".repeat(999)), session(28, "old")] }, today)!.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/, Guitar, 30 minutes: Scales slowly$/);
    expect(lines[1].match(/x+$/)![0]).toHaveLength(300);
  });
  it("is null without recent practice", () => {
    expect(describePractice({ skills, sessions: [session(28)] }, today)).toBeNull();
  });
});

const cache = new Map<string, unknown>();
vi.mock("next/cache", () => ({
  unstable_cache: (write: () => Promise<unknown>, key: string[]) => async () => {
    const id = key.join();
    if (!cache.has(id)) cache.set(id, await write());
    return cache.get(id);
  },
}));
vi.mock("next/server", async (original) => ({ ...(await original<object>()), after: () => {} }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "app.test", "x-vercel-oidc-token": "vercel" }),
  cookies: async () => ({ set: () => {}, get: () => undefined }),
}));

describe("asking for a summary", () => {
  let user: string | null;
  let claim: string;
  const gateway = vi.fn<(init: RequestInit) => Response>();
  const reply = (content: string, finish_reason = "stop") => Response.json({ choices: [{ finish_reason, message: { content } }] });

  beforeEach(() => {
    user = "ada";
    claim = "ok";
    cache.clear();
    gateway.mockReset().mockImplementation(() => reply("Going well."));
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (url.includes("/get-session")) return Response.json(user && { user: { id: user, name: "Ada Lovelace" }, session: { token: "t" } });
      if (url.includes("/rpc/claim_summary")) return Response.json(claim);
      if (url.includes("/chat/completions")) return gateway(init);
      return Response.json(url.includes("/skills") ? skills : url.includes("/sessions") ? [session(1, "Scales")] : []);
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends the practice without the name, only to services that don't train on it", async () => {
    expect(await (await POST()).json()).toEqual({ text: "Going well." });
    const init = gateway.mock.calls[0][0];
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer vercel");
    expect(init.body).toContain("Scales");
    expect(init.body).not.toMatch(/Ada|Lovelace/);
    expect(JSON.parse(init.body as string).providerOptions.gateway.disallowPromptTraining).toBe(true);
  });
  it("writes one a day for each person", async () => {
    await POST();
    await POST();
    expect(gateway).toHaveBeenCalledTimes(1);
    user = "ben";
    await POST();
    expect(gateway).toHaveBeenCalledTimes(2);
  });
  it("sends nothing for someone who is signed out", async () => {
    user = null;
    expect((await POST()).status).toBe(401);
    expect(gateway).not.toHaveBeenCalled();
  });
  it("sends nothing once a limit is reached", async () => {
    for (claim of ["person", "everyone"]) expect((await POST()).status).toBe(429);
    expect(gateway).not.toHaveBeenCalled();
    claim = "ok";
    expect((await POST()).status).toBe(200);
  });
  it("says so when the credit is used up", async () => {
    gateway.mockImplementationOnce(() => Response.json({}, { status: 402 }));
    expect((await POST()).status).toBe(429);
  });
  it("fails when the gateway does or the answer is cut off, and can be asked again", async () => {
    gateway.mockImplementationOnce(() => Response.json({}, { status: 500 })).mockImplementationOnce(() => reply("Going", "length"));
    expect((await POST()).status).toBe(502);
    expect((await POST()).status).toBe(502);
    expect((await POST()).status).toBe(200);
  });
});
