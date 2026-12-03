import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { loadSnapshot, loadImported } from "@/lib/store.ts";
import { watchlist } from "@/lib/watchlist.ts";
import { aiEnabled } from "@/lib/aiReview.ts";
import { RADAR_DATA_TAG } from "@/lib/cacheTags.ts";
import Radar from "./radar";

export default function Page() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-6xl px-4 py-12 text-[15px] text-label-2">Loading internships…</p>}>
      <Results />
    </Suspense>
  );
}

async function Results() {
  const { snapshot, lastSync } = await loadPageData();
  return <Radar snapshot={snapshot} watchlist={watchlist} aiOn={aiEnabled()} needsKey={!!process.env.SEARCH_KEY} lastSync={lastSync} />;
}

// Results only change when a search or an import saves new data, and those routes clear this tag.
// So page views are served from cache instead of reading Blob storage on every request.
async function loadPageData() {
  "use cache";
  cacheTag(RADAR_DATA_TAG);
  cacheLife("days");
  const [snap, imported] = await Promise.all([loadSnapshot(), loadImported()]);
  const lastSync = imported.reduce<string | null>((max, j) => (!max || j.importedAt > max ? j.importedAt : max), null);
  // Keep the browser payload small: no AI cache, no logos, postings trimmed (the sheet shows up to 4000 chars).
  const snapshot = snap
    ? {
        ...snap,
        aiCache: undefined,
        jobs: snap.jobs.map((j) => ({
          ...j,
          description: j.description.slice(0, 4000),
          companyInfo: j.companyInfo ? { ...j.companyInfo, logo: undefined } : undefined,
        })),
      }
    : null;
  return { snapshot, lastSync };
}
