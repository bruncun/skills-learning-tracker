// Merges the current branch into main, which updates the live site. Only with the owner's yes.
// `npm run release` brings in main and runs every check; add `-- --go` to publish as well.
import { execFileSync, spawnSync } from "node:child_process";

const LIVE = "https://skills-learning-tracker.vercel.app";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const stop = (message) => {
  console.error(message);
  process.exit(1);
};
const run = (command, ...args) => spawnSync(command, args, { stdio: "inherit" }).status === 0;

const branch = git("branch", "--show-current");
if (!branch || branch === "main") stop("Switch to the branch you want to release.");
if (git("status", "--porcelain")) stop("Commit or stash your changes first.");

git("fetch", "origin", "main");
if (git("rev-parse", "--is-shallow-repository") === "true") stop("This is a shallow clone, where a merge can go wrong. Run: git fetch --unshallow origin main");
const before = git("rev-parse", "HEAD");
if (!run("git", "merge", "--no-edit", "origin/main")) stop("Resolve the conflicts, commit, and run this again.");
if (git("diff", "--name-only", before, "HEAD", "--", "package-lock.json") && !run("npm", "ci", "--no-audit", "--no-fund")) stop("npm ci failed.");
if (!run("npm", "run", "--silent", "check", "--", "--all")) stop("Fix the checks and run this again.");
if (!process.argv.includes("--go")) {
  console.log(`${branch} is ready. Nothing was published. With the owner's yes: npm run release -- --go`);
  process.exit(0);
}

git("fetch", "origin", "main");
if (spawnSync("git", ["merge-base", "--is-ancestor", "origin/main", "HEAD"]).status !== 0) stop("main moved during the checks. Run this again.");
// everything just ran, so the pre-push checks would only repeat it
git("push", "--no-verify", "origin", branch);
// a merge commit, built without leaving the branch; the push is refused if main has moved
const merge = git("commit-tree", "HEAD^{tree}", "-p", "origin/main", "-p", "HEAD", "-m", `Merge ${branch}`);
git("push", "--no-verify", "origin", `${merge}:refs/heads/main`);
console.log(`Pushed ${merge.slice(0, 7)} to main. Waiting for Vercel…`);

for (let i = 0; i < 40; i++) {
  await new Promise((r) => setTimeout(r, 10_000));
  const answer = spawnSync("gh", ["api", `repos/{owner}/{repo}/commits/${merge}/status`, "--jq", ".state"], { encoding: "utf8" });
  if (answer.status !== 0) stop(`Can't ask GitHub about the deployment; check ${LIVE} by hand.\n${answer.stderr}`);
  const state = answer.stdout.trim();
  if (state === "failure" || state === "error") stop("The deployment failed. The live site still shows the previous version.");
  if (state !== "success") continue;
  for (const path of ["/", "/guest", "/api/practice"]) {
    const { status } = await fetch(LIVE + path);
    if (status !== 200) stop(`Deployed, but ${path} answers ${status}.`);
  }
  console.log(`Live: ${LIVE}`);
  process.exit(0);
}
stop("Still deploying after 7 minutes; check Vercel.");
