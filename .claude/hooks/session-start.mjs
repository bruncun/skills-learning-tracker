// At the start: installed packages, and whether main has moved. What this prints, the agent reads.
import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";

process.chdir(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const git = (...args) => spawnSync("git", args, { encoding: "utf8", timeout: 15_000 }).stdout?.trim() ?? "";

const installed = "node_modules/.package-lock.json";
if (!existsSync(installed) || statSync(installed).mtimeMs < statSync("package-lock.json").mtimeMs) {
  if (process.env.CLAUDE_CODE_REMOTE === "true") {
    const { status } = spawnSync("npm", ["ci", "--no-audit", "--no-fund"], { stdio: "ignore" });
    console.log(status === 0 ? "Installed the packages." : "npm ci failed; run it to see why.");
  } else {
    console.log("node_modules is missing or older than package-lock.json. Run npm ci if something doesn't resolve.");
  }
}

git("config", "core.hooksPath", ".githooks"); // npm ci does this too
git("fetch", "--quiet", "origin", "main");
const behind = Number(git("rev-list", "--count", "HEAD..origin/main"));
if (behind > 0) console.log(`origin/main has ${behind} commits that ${git("branch", "--show-current") || "this checkout"} doesn't. Merge it before starting.`);
