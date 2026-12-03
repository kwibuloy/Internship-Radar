import { loadSnapshot } from "../src/lib/store.ts";
const s = await loadSnapshot();
console.log(s ? `blob snapshot OK: ${s.jobs.length} jobs from ${s.generatedAt}` : "no snapshot in store");
