import type { RawJob } from "./types.ts";

// Internships found and checked by hand (career pages that have no free API).
// Each one drops off automatically after its deadline. Add new ones in the same shape.
const list: Omit<RawJob, "source" | "sourceTrust">[] = [];

export function curatedJobs(): RawJob[] {
  return list.map((j) => ({ ...j, source: "Hand-verified", sourceTrust: "official" }));
}
