import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/summary/route";
import { addDays, toDay } from "./dates";
import { aSession, aSkill } from "./fixtures";

const today = toDay(new Date());
const skills = [aSkill({ name: "Guitar" })];
const session = (daysAgo: number, notes: string | null = null) => aSession({ practiced_on: addDays(today, -daysAgo), notes });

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
  let practice: ReturnType<typeof session>[];
  const gateway = vi.fn<(init: RequestInit) => Response>();
  const coaching = { week: "Going well.", nudge: "", patterns: { a: "You like Mondays." }, questions: { a: "How were the scales?" }, milestones: { a: "Mostly short sessions." } };
  const reply = (content = `\`\`\`json\n${JSON.stringify({ ...coaching, patterns: { Guitar: "You like Mondays." }, questions: { Guitar: "How were the scales?", Harp: "Not a skill of theirs" }, milestones: { Guitar: "Mostly short sessions." } })}\n\`\`\``, finish_reason = "stop") => Response.json({ choices: [{ finish_reason, message: { content } }] });

  beforeEach(() => {
    user = "ada";
    claim = "ok";
    practice = [session(0), session(1, "Scales"), session(2), session(9), session(10)];
    cache.clear();
    gateway.mockReset().mockImplementation(() => reply());
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (url.includes("/get-session")) return Response.json(user && { user: { id: user, name: "Ada Lovelace" }, session: { token: "t" } });
      if (url.includes("/rpc/claim_summary")) return Response.json(claim);
      if (url.includes("/chat/completions")) return gateway(init);
      return Response.json(url.includes("/skills") ? skills : url.includes("/sessions") ? practice : []);
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends the practice without the name or notes, only to services that don't train on it", async () => {
    expect(await (await POST()).json()).toEqual(coaching);
    const init = gateway.mock.calls[0][0];
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer vercel");
    expect(init.body).toContain("Guitar, 30m");
    expect(init.body).not.toMatch(/Ada|Lovelace|Scales/);
    expect(JSON.parse(init.body as string).providerOptions.gateway.disallowPromptTraining).toBe(true);
  });
  it("writes once about the same practice, for each person", async () => {
    await POST();
    await POST();
    expect(gateway).toHaveBeenCalledTimes(1);
    user = "ben";
    await POST();
    expect(gateway).toHaveBeenCalledTimes(2);
    practice = [...practice, session(12)];
    await POST();
    expect(gateway).toHaveBeenCalledTimes(3);
  });
  it("keeps a week's questions when the practice changes", async () => {
    await POST();
    practice = [...practice, session(12)];
    gateway.mockImplementation(() => reply(JSON.stringify({ ...coaching, week: "Going better.", questions: { Guitar: "What was new?" } })));
    expect(await (await POST()).json()).toMatchObject({ week: "Going better.", questions: coaching.questions });
  });
  it("sends nothing for someone who is signed out", async () => {
    user = null;
    expect((await POST()).status).toBe(401);
    expect(gateway).not.toHaveBeenCalled();
  });
  it("sends nothing without recent practice", async () => {
    practice = [session(28)];
    expect((await POST()).status).toBe(422);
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
  it("leaves out what has a number that isn't in the practice", async () => {
    gateway.mockImplementationOnce(() => reply(JSON.stringify({ week: "2h 30m in all.", nudge: "Try 15 minutes.", patterns: { Guitar: "You did 77 sessions." }, questions: { Guitar: "Ready for 99 more?" } })));
    expect(await (await POST()).json()).toEqual({ week: "2h 30m in all.", nudge: "Try 15 minutes.", patterns: {}, questions: {}, milestones: {} });
  });
  it("keeps the whole sentences that fit their tile", async () => {
    const long = "You like to start the week early and keep it going, one short session after another, until the weekend comes around.";
    gateway.mockImplementation(() => reply(JSON.stringify({ ...coaching, week: `Going well. You start early. ${long}`, patterns: { Guitar: long }, questions: { Guitar: long } })));
    expect(await (await POST()).json()).toMatchObject({ week: "Going well. You start early.", patterns: {}, questions: {} });
  });
  it("fails when the gateway does or the answer can't be used, and can be asked again", async () => {
    gateway
      .mockImplementationOnce(() => Response.json({}, { status: 500 }))
      .mockImplementationOnce(() => reply("{", "length"))
      .mockImplementationOnce(() => reply("Going well."))
      .mockImplementationOnce(() => reply('{"nudge": "You like Mondays."}'));
    expect((await POST()).status).toBe(502);
    expect((await POST()).status).toBe(502);
    expect((await POST()).status).toBe(502);
    expect((await POST()).status).toBe(502);
    expect((await POST()).status).toBe(200);
  });
});
