// PostToolUse hook: after Claude edits a .ts/.tsx file in this repo, lint that file, type check, and run the tests.
// Exit code 2 sends the failure output back to Claude so it fixes the problem before moving on.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
let input = "";
for await (const chunk of process.stdin) input += chunk;

let file = "";
try {
  const data = JSON.parse(input);
  file = data.tool_response?.filePath ?? data.tool_input?.file_path ?? "";
} catch {
  process.exit(0);
}
const abs = path.resolve(file);
const inRepo = abs.toLowerCase().startsWith(root.toLowerCase() + path.sep) && !abs.includes(`${path.sep}node_modules${path.sep}`);
if (!inRepo || !/\.(ts|tsx)$/.test(abs)) process.exit(0);

// Each step runs node directly with an argument list (no shell), so the file path can't inject commands.
const bin = (p) => path.join(root, "node_modules", ...p.split("/"));
const steps = [
  ["lint", [bin("eslint/bin/eslint.js"), abs]],
  ["type check", [bin("typescript/bin/tsc"), "--noEmit"]],
  ["tests", ["--test", "tests/*.test.ts"]],
];
const failures = [];
for (const [name, args] of steps) {
  try {
    execFileSync(process.execPath, args, { cwd: root, stdio: ["ignore", "pipe", "pipe"], encoding: "utf8", timeout: 120000 });
  } catch (e) {
    const out = `${e.stdout ?? ""}${e.stderr ?? ""}`.split("\n").filter((l) => !/ExperimentalWarning|trace-warnings/.test(l)).join("\n");
    failures.push(`--- ${name} failed ---\n${out.slice(-3000)}`);
  }
}
if (failures.length) {
  process.stderr.write(`Checks failed after editing ${path.relative(root, abs)}:\n${failures.join("\n")}\n`);
  process.exit(2);
}
process.exit(0);
