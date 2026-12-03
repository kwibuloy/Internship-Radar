import { revalidateTag } from "next/cache";
import { RADAR_DATA_TAG } from "@/lib/cacheTags.ts";
import { runSearch } from "@/lib/search.ts";
import { loadSnapshot } from "@/lib/store.ts";

export const maxDuration = 300;

// Minimum gap between searches. The button has no login, so this stops repeated clicks (or strangers)
// from hammering the job boards and getting the site rate-limited by Workday.
const COOLDOWN_MS = 10 * 60 * 1000;

// "Run search now" button. If SEARCH_KEY is set in the environment, the request must send it.
export async function POST(request: Request) {
  const key = process.env.SEARCH_KEY;
  if (key && request.headers.get("x-search-key") !== key) {
    return Response.json({ error: "Wrong or missing search key" }, { status: 401 });
  }
  const last = await loadSnapshot();
  const age = last ? Date.now() - new Date(last.generatedAt).getTime() : Infinity;
  if (last && age < COOLDOWN_MS) {
    const wait = Math.ceil((COOLDOWN_MS - age) / 60000);
    return Response.json({ cooldown: true, minutes: wait, generatedAt: last.generatedAt, kept: last.jobs.length, rejected: last.rejected });
  }
  const snap = await runSearch();
  // New data saved: make the home page read it on the next visit.
  revalidateTag(RADAR_DATA_TAG, { expire: 0 });
  return Response.json({
    generatedAt: snap.generatedAt,
    kept: snap.jobs.length,
    rejected: snap.rejected,
    aiReviewed: snap.aiReviewed,
    sourceStats: snap.sourceStats,
  });
}
