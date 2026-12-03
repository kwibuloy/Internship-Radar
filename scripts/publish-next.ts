// Publishes the next queued commit to GitHub, one per day.
//
// How it works: development happens on the `dev` branch in this folder. `main` (what GitHub shows) lives in a
// separate worktree folder next to this one (../internship-radar-publish) so this folder's files never change.
// Each run takes the oldest commit on `dev` that isn't on `main` yet, re-dates it to now, and pushes it.
//
// Usage: npm run publish:next            (skips if something was already published today)
//        npm run publish:next -- --force (publish another one today anyway)
//        npm run publish:next -- --status
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.resolve(root, "..", "internship-radar-publish");
const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

if (!existsSync(pub)) {
  console.log(`Creating the publish folder at ${pub}…`);
  git(root, "worktree", "add", pub, "main");
}

git(pub, "fetch", "origin", "main");
if (git(pub, "rev-parse", "main") !== git(pub, "rev-parse", "origin/main")) {
  console.error("Local main and GitHub main differ. Run `git -C ../internship-radar-publish pull` or check what changed, then retry.");
  process.exit(1);
}

// Commits on dev whose changes aren't on main yet (matched by content, so re-dated copies still count as published).
const queue = git(root, "cherry", "main", "dev")
  .split("\n")
  .filter((l) => l.startsWith("+ "))
  .map((l) => l.slice(2));
const subject = (sha: string) => git(root, "log", "-1", "--format=%s", sha);

if (process.argv.includes("--status")) {
  console.log(`${queue.length} commit(s) waiting:`);
  queue.forEach((s, i) => console.log(`  day ${i + 1}: ${subject(s)}`));
  process.exit(0);
}
if (!queue.length) {
  console.log("Nothing left to publish. Commit new work on dev and it will be queued.");
  process.exit(0);
}

const today = new Date().toDateString();
const lastPublished = new Date(git(pub, "log", "-1", "--format=%aI", "main")).toDateString();
if (lastPublished === today && !process.argv.includes("--force")) {
  console.log(`Already published today ("${git(pub, "log", "-1", "--format=%s", "main")}"). ${queue.length} left. Use --force to publish another.`);
  process.exit(0);
}

const next = queue[0];
git(pub, "cherry-pick", next);
// Re-date the commit to now (author and committer) so it counts for today; the message and changes stay the same.
git(pub, "commit", "--amend", "--no-edit", "--reset-author");
git(pub, "push", "origin", "main");
console.log(`Published: ${subject(next)}`);
console.log(queue.length - 1 ? `${queue.length - 1} left (one a day → done in ${queue.length - 1} days).` : "That was the last one.");
