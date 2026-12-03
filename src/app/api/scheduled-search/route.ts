import { revalidateTag } from "next/cache";
import { RADAR_DATA_TAG } from "@/lib/cacheTags.ts";
import { runSearch } from "@/lib/search.ts";

export const maxDuration = 300;

// Called by the daily Vercel Schedule in vercel.json. Vercel sends CRON_SECRET as a bearer token.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const snap = await runSearch();
  // New data saved: make the home page read it on the next visit.
  revalidateTag(RADAR_DATA_TAG, { expire: 0 });
  return Response.json({ ok: true, kept: snap.jobs.length, at: snap.generatedAt });
}
