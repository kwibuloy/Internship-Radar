import { cacheLife, cacheTag } from "next/cache";
import { loadSnapshot, loadImported } from "@/lib/store.ts";
import { RADAR_DATA_TAG } from "@/lib/cacheTags.ts";

// Results only change when a search or an import saves new data, and those routes clear this tag.
// So page views (the radar and the VA Garden) are served from cache instead of reading Blob on every request.
export async function loadPageData() {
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
