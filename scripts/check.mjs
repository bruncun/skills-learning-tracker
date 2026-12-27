// Everything CI checks, at the same time and quiet unless something fails.
// `npm run check` before committing, `npm run check -- --all` before a release.
import { spawn } from "node:child_process";

const all = process.argv.includes("--all");

function run(name, command, args) {
  const start = Date.now();
  return new Promise((resolve) => {
    let output = "";
    const child = spawn(command, args, { env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: undefined } });
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("close", (code) => {
      console.log(`${code === 0 ? "ok  " : "FAIL"} ${name} (${((Date.now() - start) / 1000).toFixed(1)}s)`);
      resolve({ name, code, output });
    });
  });
}

const npm = (script) => run(script, "npm", ["run", "--silent", script]);
const results = await Promise.all([npm("lint"), npm("typecheck"), npm("test")]);
// one after the other: both build the app
if (all) results.push(await npm("build"), await npm("e2e"));

const failed = results.filter(({ code }) => code !== 0);
for (const { name, output } of failed) console.log(`\n--- ${name} ---\n${output.trim()}`);
process.exit(failed.length > 0 ? 1 : 0);
