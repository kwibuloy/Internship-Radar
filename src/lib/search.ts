import type { Job, RawJob, Snapshot } from "./types.ts";
import { fetchKalibrr } from "./sources/kalibrr.ts";
import { fetchHimalayas, fetchRemotive, fetchJobicy, fetchRemoteOk } from "./sources/remoteBoards.ts";
import { fetchAts } from "./sources/ats.ts";
import { fetchWorkable } from "./sources/workable.ts";
import { evaluate } from "./filter.ts";
import { aiReview } from "./aiReview.ts";
import { curatedJobs } from "./curated.ts";
import { loadSnapshot, saveSnapshot, loadImported } from "./store.ts";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Same job, different board: "Citibank Philippines" vs "Citi", "Procter & Gamble Philippines" vs "Procter & Gamble".
const ALIASES: Record<string, string> = { citibank: "citi", pg: "procter", "p g": "procter", jpmorgan: "jpmorgan", "j p": "jpmorgan" };
function dedupeKey(company: string, title: string) {
  let c = norm(company).replace(/\b(philippines|phils?|ph|inc|corp|corporation|holdings|ltd|limited|co|company|group|the|global|services)\b/g, " ").replace(/\s+/g, " ").trim();
  c = ALIASES[c] ?? ALIASES[c.split(" ")[0]] ?? c.split(" ")[0] ?? c;
  const t = norm(title).replace(/\b(start asap|asap|remote|hybrid|onsite)\b/g, " ").replace(/\s+/g, " ").trim().slice(0, 45);
  return `${c}|${t}`;
}

export async function runSearch(opts: { useAi?: boolean; save?: boolean } = {}): Promise<Snapshot> {
  const now = new Date();
  const sourceStats: Snapshot["sourceStats"] = [];
  const track = async (name: string, fn: () => Promise<RawJob[]>) => {
    const t0 = Date.now();
    try {
      const jobs = await fn();
      sourceStats.push({ source: name, fetched: jobs.length, ok: true });
      console.log(`[timing] ${name}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      return jobs;
    } catch (e) {
      sourceStats.push({ source: name, fetched: 0, ok: false, error: (e as Error).message });
      return [];
    }
  };

  let sourceErrors: string[] = [];
  const results = await Promise.all([
    track("Kalibrr (PH)", fetchKalibrr),
    track("Company career sites", async () => {
      const { jobs, errors } = await fetchAts();
      sourceErrors = errors;
      return jobs;
    }),
    track("Workable", fetchWorkable),
    track("Himalayas (remote)", fetchHimalayas),
    track("Remotive (remote)", fetchRemotive),
    track("Jobicy (remote)", fetchJobicy),
    track("Remote OK (remote)", fetchRemoteOk),
  ]);
  const imported = await loadImported();
  const now0 = Date.now();
  const freshImports = imported.filter((j) => !j.deadline || new Date(j.deadline).getTime() >= now0);
  sourceStats.push({ source: "Browser imports (Prosple, JobStreet…)", fetched: freshImports.length, ok: true });
  const rank = { official: 0, "verified-board": 1, board: 2 } as const;
  const raw: RawJob[] = [...curatedJobs(), ...results.flat(), ...freshImports].sort((a, b) => rank[a.sourceTrust] - rank[b.sourceTrust]);

  // If a site refused to send a job's details this time, reuse what the last run saved.
  const prev = await loadSnapshot();
  const prevById = new Map(prev?.jobs.map((j) => [j.id, j]) ?? []);
  for (const r of raw) {
    const old = prevById.get(r.id);
    if (old && !r.description.trim()) {
      r.description = old.description;
      r.postedAt ??= old.postedAt;
      r.deadline ??= old.deadline;
      r.hybrid ??= old.hybrid;
    }
  }

  // A source that "works" but returns nothing two runs in a row is probably broken (changed API, blocked).
  for (const s of sourceStats) {
    const before = prev?.sourceStats.find((p) => p.source === s.source);
    if (s.ok && s.fetched === 0 && before && before.fetched === 0) s.warning = "No listings two runs in a row";
  }

  let rejected = 0;
  const rejectReasons: Record<string, number> = {};
  const kept: Job[] = [];
  const dedupe = new Set<string>();
  for (const r of raw) {
    const key = dedupeKey(r.company, r.title);
    if (dedupe.has(key)) continue;
    dedupe.add(key);
    const e = evaluate(r, now);
    if ("rejected" in e) {
      rejected++;
      const reason = e.rejected.startsWith("Remote but only for") ? "Remote but not open to the Philippines" : e.rejected;
      rejectReasons[reason] = (rejectReasons[reason] ?? 0) + 1;
      continue;
    }
    kept.push({ ...e, curated: r.source === "Hand-verified" });
  }
  kept.sort((a, b) => b.score - a.score);

  let jobs = kept;
  let aiReviewed = 0;
  let aiCache = prev?.aiCache ?? {};
  if (opts.useAi !== false) {
    const r = await aiReview(kept, aiCache);
    jobs = r.jobs.sort((a, b) => b.score - a.score);
    aiReviewed = r.reviewed;
    aiCache = r.cache;
    rejected += r.dropped.length;
  }

  // Remember when each job was first seen, so the site can flag new ones.
  const firstSeen = new Map(prev?.jobs.map((j) => [j.id, j.firstSeen ?? prev.generatedAt]) ?? []);
  for (const j of jobs) j.firstSeen = firstSeen.get(j.id) ?? now.toISOString();

  const snap: Snapshot = { generatedAt: now.toISOString(), jobs, sourceStats, rejected, rejectReasons, sourceErrors, aiReviewed, aiCache };
  if (opts.save !== false) await saveSnapshot(snap);
  return snap;
}

// Adds freshly imported listings to the current results without re-running every source.
export async function addToSnapshot(raw: RawJob[]): Promise<{ added: number; rejected: number }> {
  const now = new Date();
  const snap = (await loadSnapshot()) ?? { generatedAt: now.toISOString(), jobs: [], sourceStats: [], rejected: 0, aiReviewed: 0 };
  const keys = new Set(snap.jobs.map((j) => dedupeKey(j.company, j.title)));
  const ids = new Set(snap.jobs.map((j) => j.id));
  let rejected = 0;
  const fresh: Job[] = [];
  for (const r of raw) {
    const key = dedupeKey(r.company, r.title);
    if (ids.has(r.id) || keys.has(key)) continue;
    keys.add(key);
    const e = evaluate(r, now);
    if ("rejected" in e) {
      rejected++;
      continue;
    }
    fresh.push({ ...e, firstSeen: now.toISOString() });
  }
  const r = await aiReview(fresh, snap.aiCache ?? {});
  snap.jobs = [...snap.jobs, ...r.jobs].sort((a, b) => b.score - a.score);
  snap.aiCache = { ...(snap.aiCache ?? {}), ...r.cache };
  snap.rejected += rejected + r.dropped.length;
  await saveSnapshot(snap);
  return { added: r.jobs.length, rejected: rejected + r.dropped.length };
}
