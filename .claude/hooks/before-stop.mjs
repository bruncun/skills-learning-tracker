// Before a turn ends with changed code: types, and the tests that touch the changed files.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
process.chdir(root);
if (JSON.parse(readFileSync(0, "utf8")).stop_hook_active) process.exit(0); // it has had its chance to fix this
if (!existsSync("node_modules")) process.exit(0);

const run = (command, args) => spawnSync(command, args, { encoding: "utf8", env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: undefined } });
const lines = (args) => run("git", args).stdout.split("\n").filter(Boolean);
const changed = [...lines(["diff", "--name-only", "--diff-filter=d", "HEAD"]), ...lines(["ls-files", "--others", "--exclude-standard"])]
  .filter((file) => /\.(tsx?|mts|sql|json)$/.test(file));
if (changed.length === 0) process.exit(0);

// nothing changed since this last passed
const hash = createHash("sha256");
for (const file of changed) hash.update(file).update(readFileSync(file));
const state = hash.digest("hex");
const passed = "node_modules/.cache/before-stop";
if (existsSync(passed) && readFileSync(passed, "utf8") === state) process.exit(0);

const code = changed.filter((file) => /^(src|db)\//.test(file));
const checks = [
  ["types", run("npm", ["run", "--silent", "typecheck"])],
  // schema.test.ts reads the SQL as a file, so vitest can't see that they are related
  ...(code.length > 0
    ? [["tests", run("npx", ["vitest", "related", "--run", "--passWithNoTests", ...code, ...(code.includes("db/schema.sql") ? ["db/schema.test.ts"] : [])])]]
    : []),
];
const failed = checks.filter(([, { status }]) => status !== 0);
if (failed.length > 0) {
  for (const [name, { stdout, stderr }] of failed) console.error(`--- ${name} failed ---\n${(stdout + stderr).trim().slice(-6000)}`);
  process.exit(2); // keeps the turn going, with this as the reason
}
mkdirSync("node_modules/.cache", { recursive: true });
writeFileSync(passed, state);
