// Stands in for Neon, so the signed-in app runs without an account, a network or anyone's
// real data. It answers the few auth and data requests the app makes, from memory.
// It also stands in for the AI service that writes summaries.
// Row-level security is not here: db/schema.test.ts covers it with a real Postgres.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const PORT = Number(process.env.FAKE_NEON_PORT ?? 4010);
const COOKIE = "__Secure-neon-auth.session_token";
const DEMO = "demo@example.com"; // already has practice, like anyone who signs up with an address that starts with "demo"; others start empty

const sample = JSON.parse(readFileSync(new URL("../data/sample-skills.json", import.meta.url), "utf8"));
const accounts = new Map(); // email → { user, password, tables }

function demoTables() {
  const age = Date.now() - Date.parse("2026-03-19T12:00:00Z"); // the file's newest day becomes today
  const day = (date) => new Date(Date.parse(`${date}T12:00:00Z`) + Math.floor(age / 86_400_000) * 86_400_000).toLocaleDateString("en-CA");
  const ids = new Map(sample.skills.map((skill) => [skill.id, randomUUID()]));
  return {
    skills: sample.skills.map((s) => ({
      id: ids.get(s.id),
      name: s.name,
      color: s.color,
      goal_type: s.goal?.type ?? null,
      goal_hours: s.goal?.targetHours ?? null,
      created_at: s.createdAt,
    })),
    sessions: sample.sessions.map((s) => ({
      id: randomUUID(),
      skill_id: ids.get(s.skillId),
      duration_minutes: s.durationMinutes,
      practiced_on: day(s.date),
      notes: s.notes,
      created_at: s.createdAt,
    })),
    preferences: [],
  };
}

function addAccount(name, email, password, tables = { skills: [], sessions: [], preferences: [] }) {
  const now = new Date().toISOString();
  const account = { user: { id: randomUUID(), name, email, emailVerified: true, createdAt: now, updatedAt: now }, password, tables };
  accounts.set(email, account);
  return account;
}
addAccount("Demo Person", DEMO, "practice", demoTables());

const base64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const tokenFor = ({ email }) => `${base64({ alg: "none" })}.${base64({ sub: email, role: "authenticated", exp: Math.floor(Date.now() / 1000) + 86_400 })}.fake`;
const accountOf = (token) => {
  try {
    return accounts.get(JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).sub);
  } catch {
    return undefined;
  }
};

function sessionOf({ user }) {
  const now = new Date().toISOString();
  const token = tokenFor(user);
  return { user, session: { id: user.id, userId: user.id, token, expiresAt: new Date(Date.now() + 86_400_000).toISOString(), createdAt: now, updatedAt: now } };
}

function auth(path, request, body) {
  const signIn = (account) => {
    const token = tokenFor(account.user);
    return { json: { redirect: false, token, user: account.user }, headers: { "set-auth-jwt": token, "set-cookie": `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=None` } };
  };
  switch (path) {
    case "/get-session": {
      const cookie = (request.headers.cookie ?? "").split("; ").find((c) => c.startsWith(`${COOKIE}=`));
      const account = cookie && accountOf(cookie.slice(COOKIE.length + 1));
      return account ? { json: sessionOf(account), headers: { "set-auth-jwt": tokenFor(account.user) } } : { json: null };
    }
    case "/sign-in/email": {
      const account = accounts.get(body.email);
      return account?.password === body.password ? signIn(account) : { status: 401, json: { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password" } };
    }
    case "/sign-up/email":
      if (accounts.has(body.email)) return { status: 422, json: { code: "USER_ALREADY_EXISTS", message: "User already exists. Use another email." } };
      return signIn(addAccount(body.name, body.email, body.password, body.email.startsWith("demo") ? demoTables() : undefined));
    case "/sign-out":
      return { json: { success: true }, headers: { "set-cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None` } };
    case "/request-password-reset":
      return { json: { status: true } };
  }
}

function data(table, query, request, body) {
  const account = accountOf((request.headers.authorization ?? "").replace(/^Bearer /, ""));
  if (!account) return { status: 401, json: { message: "not signed in" } };
  const { tables } = account;
  const matches = (row) => [...query].every(([column, value]) => !value.startsWith("eq.") || String(row[column]) === value.slice(3));

  if (request.method === "GET") {
    const rows = tables[table].filter(matches);
    for (const [column, direction] of (query.get("order") ?? "").split(",").filter(Boolean).map((o) => o.split(".")).reverse()) {
      rows.sort((a, b) => String(a[column]).localeCompare(String(b[column])) * (direction === "desc" ? -1 : 1));
    }
    const from = Number(query.get("offset") ?? 0);
    return { json: rows.slice(from, from + Number(query.get("limit") ?? rows.length)) };
  }
  if (request.method === "POST") {
    for (const row of [body].flat()) {
      const key = table === "preferences" ? () => true : (r) => r.id === row.id;
      const existing = tables[table].find(key);
      if (!existing) tables[table].push({ id: randomUUID(), created_at: new Date().toISOString(), ...row });
      else if (!request.headers.prefer?.includes("ignore-duplicates")) Object.assign(existing, row);
    }
    return { status: 201 };
  }
  if (request.method === "PATCH") tables[table].filter(matches).forEach((row) => Object.assign(row, body));
  if (request.method === "DELETE") {
    tables[table] = tables[table].filter((row) => !matches(row));
    tables.sessions = tables.sessions.filter((s) => tables.skills.some((skill) => skill.id === s.skill_id));
  }
  return { status: 204 };
}

// up to three a day each, like claim_summary() in db/schema.sql
function claimSummary(request) {
  const account = accountOf((request.headers.authorization ?? "").replace(/^Bearer /, ""));
  if (!account) return { status: 401, json: { message: "not signed in" } };
  account.asked = (account.asked ?? 0) + 1;
  return { json: account.asked > 3 ? "person" : "ok" };
}

const ai = ({ messages }) => {
  const { thisWeekSinceMonday: week, skills } = JSON.parse(messages.at(-1).content.split("\n")[0]);
  const bySkill = (list, text) => Object.fromEntries(list.map((skill) => [skill.name, text(skill)]));
  const answer = {
    week: `Made up by the stand-in. This week has ${week.time} in it.`,
    nudge: "The stand-in would keep this streak going.",
    patterns: bySkill(skills.filter((skill) => skill.enoughForPattern), ({ name }) => `The stand-in noticed something about ${name}. It suggests 15 minutes tomorrow.`),
    questions: bySkill(skills, ({ name }) => `What did AI ask about ${name}?`),
    milestones: bySkill(skills.filter((skill) => skill.milestoneSoon), ({ started }) => `Made up by the stand-in: you started in ${started}.`),
  };
  return { json: { choices: [{ finish_reason: "stop", message: { content: JSON.stringify(answer) } }] } };
};

createServer(async (request, response) => {
  const url = new URL(request.url, `http://localhost:${PORT}`);
  let text = "";
  for await (const chunk of request) text += chunk;
  const body = text ? JSON.parse(text) : undefined;
  const table = url.pathname.match(/^\/data\/(skills|sessions|preferences)$/)?.[1];
  // to see the placeholder: sign up with an address that starts with "slow"
  if (table && request.method === "GET" && accountOf((request.headers.authorization ?? "").slice(7))?.user.email.startsWith("slow")) await new Promise((done) => setTimeout(done, 1000));
  const answer = table
    ? data(table, url.searchParams, request, body)
    : url.pathname === "/data/rpc/claim_summary"
      ? claimSummary(request)
    : url.pathname === "/ai/chat/completions"
      ? ai(body)
    : url.pathname.startsWith("/auth/") && auth(url.pathname.slice(5), request, body);
  // loud on purpose: the app has started to use something this file doesn't know
  if (!answer) console.error(`fake-neon: no answer for ${request.method} ${url.pathname}`);
  const { status = 200, json, headers } = answer || { status: 501, json: { message: "fake-neon doesn't know this address" } };
  response.writeHead(status, { "content-type": "application/json", ...headers });
  response.end(json === undefined ? undefined : JSON.stringify(json));
}).listen(PORT, () => console.log(`fake-neon: http://localhost:${PORT} · sign in with ${DEMO} / practice`));
