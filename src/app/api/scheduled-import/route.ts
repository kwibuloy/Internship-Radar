import { revalidateTag } from "next/cache";
import { RADAR_DATA_TAG } from "@/lib/cacheTags.ts";
import { addToSnapshot } from "@/lib/search.ts";
import { mergeImports } from "@/lib/sources/imported.ts";
import { fetchNewOnlineJobs } from "@/lib/sources/vaSources.ts";
import { loadImported, saveImported } from "@/lib/store.ts";

export const maxDuration = 300;

// Daily (vercel.json), an hour before the main search: adds new OnlineJobs.ph posts to the imported listings.
// Separate from the search because the site asks for 5 seconds between requests, which would eat the search's time limit.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const known = new Set((await loadImported()).map((j) => j.url));
  const { jobs, pages, failed } = await fetchNewOnlineJobs(known);
  console.log(`[scheduled-import] pages ${pages}, failed ${failed}, new ${jobs.length}`);
  if (jobs.length) {
    // Read again: the bookmark may have saved listings while the pages were loading.
    await saveImported(mergeImports(await loadImported(), jobs));
    await addToSnapshot(jobs);
    revalidateTag(RADAR_DATA_TAG, { expire: 0 });
  }
  // Nothing readable means blocked or a changed page: fail so it shows up as an error in Vercel.
  return Response.json({ pages, failed, new: jobs.length }, { status: pages ? 200 : 502 });
}
