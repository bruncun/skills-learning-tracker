import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// Runs schema.sql in an in-memory Postgres, with stand-ins for what Neon provides:
// the authenticated and anonymous roles, and auth.user_id() for whoever is signed in.
const NEON_STUBS = `
  create role authenticated;
  create role anonymous;
  create schema auth;
  create function auth.user_id() returns text language sql stable
    as $$ select nullif(current_setting('test.user_id', true), '') $$;
  grant usage on schema auth to authenticated, anonymous;
`;

const db = new PGlite();

/** Runs one statement the way the Data API does: as a role, for one user. */
async function as<Row>(user: string | null, sql: string, values: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('test.user_id', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anonymous"}`);
    return tx.query<Row>(sql, values);
  });
}

async function addSkill(user: string, name = "Guitar") {
  const { rows } = await as<{ id: string }>(user, "insert into skills (name) values ($1) returning id", [name]);
  return rows[0].id;
}

const addSession = (user: string, skillId: string, minutes = 30) =>
  as<{ id: string }>(
    user,
    "insert into sessions (skill_id, duration_minutes, practiced_on) values ($1, $2, '2026-03-19') returning id",
    [skillId, minutes],
  );

beforeAll(async () => {
  await db.exec(NEON_STUBS);
  await db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
});
beforeEach(() => db.exec("truncate skills, sessions, preferences, summary_requests"));
afterAll(() => db.close());

describe("each person's data is private", () => {
  it("has row-level security on every table", async () => {
    const { rows } = await db.query<{ relname: string }>(
      "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity",
    );
    expect(rows).toEqual([]);
  });

  it.each(["skills", "sessions", "preferences"])("shows %s to their owner only", async (table) => {
    await addSession("ana", await addSkill("ana"));
    await as("ana", "insert into preferences default values");
    expect((await as("ana", `select * from ${table}`)).rows).toHaveLength(1);
    expect((await as("ben", `select * from ${table}`)).rows).toHaveLength(0);
  });

  it("ignores attempts to change or delete someone else's rows", async () => {
    await addSession("ana", await addSkill("ana"));
    const attempts = [
      "update skills set name = 'Taken'",
      "update sessions set notes = 'Taken'",
      "delete from sessions",
      "delete from skills",
    ];
    for (const sql of attempts) expect((await as("ben", sql)).affectedRows).toBe(0);
    expect((await as("ana", "select name from skills")).rows).toEqual([{ name: "Guitar" }]);
    expect((await as("ana", "select notes from sessions")).rows).toEqual([{ notes: null }]);
  });

  it("refuses rows written in someone else's name", async () => {
    await expect(as("ben", "insert into skills (name, user_id) values ('Piano', 'ana')")).rejects.toThrow(/row-level security/);
    await addSkill("ben");
    await expect(as("ben", "update skills set user_id = 'ana'")).rejects.toThrow(/row-level security/);
  });

  it("refuses a session on someone else's skill", async () => {
    const skill = await addSkill("ana");
    await expect(addSession("ben", skill)).rejects.toThrow(/foreign key/);
  });

  it("gives visitors who aren't signed in nothing", async () => {
    await expect(as(null, "select * from skills")).rejects.toThrow(/permission denied/);
    await expect(as(null, "insert into skills (name, user_id) values ('Piano', 'ana')")).rejects.toThrow(/permission denied/);
  });
});

describe("saving a new row again after a lost answer", () => {
  const save = (user: string, name: string) =>
    as(
      user,
      `insert into skills (id, name) values ('00000000-0000-4000-8000-000000000001', $1)
       on conflict (id) do update set name = excluded.name`,
      [name],
    );

  it("doesn't add it twice", async () => {
    await save("ana", "Guitar");
    await save("ana", "Guitar");
    expect((await as("ana", "select name from skills")).rows).toEqual([{ name: "Guitar" }]);
  });

  it("can't be used to overwrite someone else's row", async () => {
    await save("ana", "Guitar");
    await expect(save("ben", "Taken")).rejects.toThrow(/row-level security/);
    expect((await as("ana", "select name from skills")).rows).toEqual([{ name: "Guitar" }]);
  });
});

describe("the database rejects bad data", () => {
  it.each([0, -5, 1441])("a session of %i minutes", async (minutes) => {
    const skill = await addSkill("ana");
    await expect(addSession("ana", skill, minutes)).rejects.toThrow(/check constraint/);
  });

  it.each(["", "   ", "x".repeat(61)])("a skill named %j", async (name) => {
    await expect(addSkill("ana", name)).rejects.toThrow(/check constraint/);
  });

  it("a goal with a type but no hours", async () => {
    await expect(as("ana", "insert into skills (name, goal_type) values ('Piano', 'weekly')")).rejects.toThrow(/check constraint/);
  });

  it("nothing left over when a skill is deleted", async () => {
    await addSession("ana", await addSkill("ana"));
    await as("ana", "delete from skills");
    expect((await as("ana", "select * from sessions")).rows).toHaveLength(0);
  });
});

describe("AI summaries are limited", () => {
  const claim = async (user: string | null) => (await as<{ claim_summary: string }>(user, "select claim_summary()")).rows[0].claim_summary;

  it("to three requests a day for each person", async () => {
    expect([await claim("ana"), await claim("ana"), await claim("ana"), await claim("ana")]).toEqual(["ok", "ok", "ok", "person"]);
    expect(await claim("ben")).toBe("ok");
  });
  it("to forty a day for everyone, starting over the next day", async () => {
    await db.exec("insert into summary_requests select 'user' || n, (now() at time zone 'utc')::date, 2 from generate_series(1, 20) n");
    expect(await claim("ana")).toBe("everyone");
    await db.exec("update summary_requests set day = day - 1");
    expect(await claim("ana")).toBe("ok");
  });
  it("and nobody can read or reset the count", async () => {
    await claim("ana");
    await expect(as("ana", "select * from summary_requests")).rejects.toThrow(/permission denied/);
    await expect(as("ana", "delete from summary_requests")).rejects.toThrow(/permission denied/);
    await expect(claim(null)).rejects.toThrow(/permission denied/);
  });
});
