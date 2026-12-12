import { revalidateTag } from "next/cache";
import { RADAR_DATA_TAG } from "@/lib/cacheTags.ts";
import { checkPage, nextToCheck, type Checks } from "@/lib/openCheck.ts";
import { addChecks, loadChecks, loadSnapshot } from "@/lib/store.ts";

export const maxDuration = 300;

const PAUSE_MS = 5000; // OnlineJobs.ph asks for 5 seconds between requests (robots.txt)
const BUDGET_MS = 240 * 1000;
const FRESH_MS = 60 * 60 * 1000;

async function save(fresh: Checks) {
  await addChecks(fresh);
  // Closed posts are filtered out when the page data is read, so it has to be read again.
  if (Object.values(fresh).some((c) => !c.open)) revalidateTag(RADAR_DATA_TAG, { expire: 0 });
}

// Scheduled in vercel.json: works through the VA list a batch at a time and takes closed posts off the page.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const start = Date.now();
  const [snap, checks] = await Promise.all([loadSnapshot(), loadChecks()]);
  const open = (snap?.jobs ?? []).filter((j) => j.track === "va" && checks[j.id]?.open !== false);
  const fresh: Checks = {};
  let unknown = 0;
  for (const j of nextToCheck(open, checks, Math.floor(BUDGET_MS / PAUSE_MS))) {
    const t = Date.now();
    if (t - start > BUDGET_MS) break;
    const v = await checkPage(j);
    if (v === "unknown") unknown++;
    else fresh[j.id] = { at: new Date().toISOString(), open: v === "open" };
    if (unknown >= 5 && !Object.keys(fresh).length) break; // the site is refusing us; don't keep knocking
    await new Promise((r) => setTimeout(r, Math.max(0, PAUSE_MS - (Date.now() - t))));
  }
  await save(fresh);
  const closed = Object.values(fresh).filter((c) => !c.open).length;
  console.log(`[check-open] checked ${Object.keys(fresh).length}, closed ${closed}, unknown ${unknown}`);
  return Response.json({ checked: Object.keys(fresh).length, closed, unknown });
}

// One post, when she opens it. Takes only an id from our own list, so it can't be used to fetch other addresses.
export async function POST(request: Request) {
  const { id } = (await request.json().catch(() => ({}))) as { id?: unknown };
  if (typeof id !== "string") return Response.json({ error: "Missing id" }, { status: 400 });
  const [snap, checks] = await Promise.all([loadSnapshot(), loadChecks()]);
  const known = checks[id];
  if (known && (!known.open || Date.now() - new Date(known.at).getTime() < FRESH_MS)) return Response.json({ open: known.open });
  const job = snap?.jobs.find((j) => j.id === id && j.track === "va");
  if (!job) return Response.json({ open: null });
  const v = await checkPage(job);
  if (v === "unknown") return Response.json({ open: null });
  await save({ [id]: { at: new Date().toISOString(), open: v === "open" } });
  return Response.json({ open: v === "open" });
}
