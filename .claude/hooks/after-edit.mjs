// After each edit: lint that one file, so a mistake is fixed while its context is fresh.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const file = JSON.parse(readFileSync(0, "utf8")).tool_input?.file_path ?? "";
const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const eslint = `${root}/node_modules/eslint/bin/eslint.js`;
if (!file.startsWith(`${root}/`) || !/\.(ts|tsx|mts|mjs)$/.test(file) || !existsSync(file) || !existsSync(eslint)) process.exit(0);

// errors only: a warning is often just an import whose use comes with the next edit
const { status, stdout, stderr } = spawnSync("node", [eslint, "--quiet", "--no-warn-ignored", file], { cwd: root, encoding: "utf8" });
if (status) {
  console.error(stdout + stderr);
  process.exit(2); // shows the output to the agent
}
