// Prints JS that runs the bookmarklet's sweep in a browser tab (Prosple/JobStreet) and sends the result to the Radar.
// Used by the import-boards skill to test the bookmarklet without installing it. Pass the site origin to target.
import { EXTRACTOR, PROSPLE_PAGES, JOBSTREET_PAGES, ONLINEJOBS_SEARCHES } from "../src/lib/bookmarklet.ts";

// Usage: node scripts/print-bookmarklet-test.ts [origin] [--dry-run]   (--dry-run only collects, never sends)
const dry = process.argv.includes("--dry-run");
const origin = process.argv.slice(2).find((a) => a.startsWith("http")) ?? "https://internship-radar-henna.vercel.app";
const code = EXTRACTOR.replace("__PROSPLE__", JSON.stringify(PROSPLE_PAGES)).replace("__JOBSTREET__", JSON.stringify(JOBSTREET_PAGES)).replace("__ONLINEJOBS__", JSON.stringify(ONLINEJOBS_SEARCHES));
const send = dry
  ? `return JSON.stringify({ count: cards.length, sample: cards.slice(0, 3) });`
  : `const r = await fetch(${JSON.stringify(origin + "/api/import")}, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cards }) });
  return JSON.stringify(await r.json());`;
console.log(`${code}
(async () => {
  const cards = await radarSweep(() => {});
  ${send}
})()`);
