// Run the search from a terminal:  npm run search   (add -- --no-ai to skip the AI pass)
import { runSearch } from "../src/lib/search.ts";

const useAi = !process.argv.includes("--no-ai");
const t = Date.now();
const snap = await runSearch({ useAi });
console.log(`Done in ${((Date.now() - t) / 1000).toFixed(1)}s. Kept ${snap.jobs.length}, rejected ${snap.rejected}, AI-reviewed ${snap.aiReviewed}.`);
for (const s of snap.sourceStats) console.log(`  ${s.ok ? "ok " : "ERR"} ${s.source}: ${s.fetched}${s.error ? " — " + s.error : ""}`);
for (const j of snap.jobs.slice(0, 200))
  console.log(`${String(j.score).padStart(3)} [${j.track}] [${j.credibility.level}] ${j.title} — ${j.company} — ${j.location} — paid:${j.paid} — ${j.url}`);
