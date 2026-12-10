import { revalidateTag } from "next/cache";
import { RADAR_DATA_TAG } from "@/lib/cacheTags.ts";
import { parseCard, mergeImports, IMPORT_ORIGINS, type ImportedCard } from "@/lib/sources/imported.ts";
import { loadImported, saveImported } from "@/lib/store.ts";
import { addToSnapshot } from "@/lib/search.ts";
import type { RawJob } from "@/lib/types.ts";

export const maxDuration = 120;

// Receives listings from the "Sync job boards" bookmarklet, which runs on Prosple/JobStreet/LinkedIn/Indeed.
// No key is needed when the request comes from one of those sites (browsers set the Origin header and
// scripts on a page can't fake it) and every listing links back to that same site. Anything else needs IMPORT_KEY.
function corsHeaders(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && IMPORT_ORIGINS[origin] ? origin : "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Import-Key",
    Vary: "Origin",
  };
}

export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request.headers.get("origin")) });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);
  let body: { cards?: ImportedCard[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400, headers });
  }
  const cards = (body.cards ?? [])
    .slice(0, 1500)
    .filter((c) => typeof c?.url === "string" && /^https:\/\//.test(c.url) && typeof c.text === "string");

  const key = process.env.IMPORT_KEY;
  const hasKey = !!key && request.headers.get("x-import-key") === key;
  const boardRe = origin ? IMPORT_ORIGINS[origin] : undefined;
  const fromBoard = !!boardRe && cards.every((c) => boardRe.test(c.url));
  if (!hasKey && !fromBoard) {
    return Response.json({ error: "Imports must come from Prosple, JobStreet, LinkedIn or Indeed" }, { status: 403, headers });
  }

  const parsed = cards.map((c) => parseCard({ ...c, text: c.text.slice(0, 2000) })).filter((j): j is RawJob => !!j);
  await saveImported(mergeImports(await loadImported(), parsed));
  const { added, rejected } = await addToSnapshot(parsed);
  // New data saved: make the home page read it on the next visit.
  revalidateTag(RADAR_DATA_TAG, { expire: 0 });
  return Response.json({ received: cards.length, parsed: parsed.length, added, filteredOut: rejected }, { headers });
}
