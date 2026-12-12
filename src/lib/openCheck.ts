// Finds out whether a VA post is still taking applications. Feeds and the bookmark import only say a post existed
// once: boards delete posts, and Himalayas keeps "Apply now" on jobs the employer already pulled.
import type { RawJob } from "./types.ts";
import { UA, getJson } from "./sources/util.ts";
import { EMPLOYER_BOARDS, type Board } from "./employerBoards.ts";

export type Check = { at: string; open: boolean };
export type Checks = Record<string, Check>; // by job id
export type Verdict = "open" | "closed" | "unknown";

const DAY = 86400000;
const isOnlineJobs = (j: { url: string }) => /^https:\/\/www\.onlinejobs\.ph\/jobseekers\/job\//.test(j.url);
const isWorkable = (j: { url: string }) => /^https:\/\/jobs\.workable\.com\//.test(j.url);
const employerOf = (j: { url: string }) => j.url.match(/^https:\/\/himalayas\.app\/companies\/([^/]+)\//)?.[1];
export const canCheckPage = (j: { url: string }) => isOnlineJobs(j) || isWorkable(j);

const CLOSED_RE =
  /\b(job no longer posted|job post has been deleted|no longer (accepting|advertised|available)|not accepting (new )?applica\w+|applications? (are|is) (now )?closed|(job|position|role|post|listing) (has been|is|was) (now )?(closed|filled|expired))\b/i;
// Employers also close a post by editing its title: "CLOSED - Virtual Assistant", "[FILLED] Executive Assistant".
const CLOSED_TITLE_RE = /^\W*(closed|filled|position filled|expired|no longer hiring)\b(?!\s*(captions?|deals?))|[([]\s*(closed|filled|expired)\s*[)\]]|[-–|:]\s*(closed|filled)\s*$/i;

export const closedTitle = (title: string) => CLOSED_TITLE_RE.test(title);

// What an OnlineJobs.ph or Workable answer means. Anything odd (blocked, server error) is "unknown", never "closed".
export function pageVerdict(status: number, body: string): Verdict {
  if (status === 404 || status === 410) return "closed";
  if (status !== 200) return "unknown";
  if (body.trimStart().startsWith("{")) {
    const state = body.match(/"state":"(\w+)"/)?.[1];
    return !state ? "unknown" : state === "published" ? "open" : "closed";
  }
  const text = body.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  // Only the part above the job's own text: a description may say "no longer available" about something else.
  const top = text.split("JOB OVERVIEW")[0];
  if (CLOSED_RE.test(top)) return "closed";
  return /register as jobseeker to apply/i.test(top) ? "open" : "unknown";
}

export async function checkPage(j: RawJob): Promise<Verdict> {
  if (closedTitle(j.title)) return "closed";
  if (!canCheckPage(j)) return "unknown";
  const url = isWorkable(j) ? `https://jobs.workable.com/api/v1/jobs/${j.id.replace(/^workable-/, "")}` : j.url;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15000), cache: "no-store" });
    return pageVerdict(res.status, await res.text());
  } catch {
    return "unknown";
  }
}

const norm = (s: string) => s.toLowerCase().replace(/&amp;/g, "&").replace(/[^a-z0-9]+/g, "");

// Himalayas blocks page checks, so its jobs are compared with the employer's own hiring page.
export function boardVerdict(title: string, openTitles: string[] | undefined): Verdict {
  if (!openTitles?.length) return "unknown"; // an empty answer is more likely a hiccup than a company with no jobs
  return openTitles.some((t) => norm(t) === norm(title)) ? "open" : "closed";
}

async function boardTitles([system, slug]: Board): Promise<string[]> {
  switch (system) {
    case "workable":
      return (await getJson(`https://apply.workable.com/api/v1/widget/accounts/${slug}`)).jobs.map((j: { title: string }) => j.title);
    case "lever":
      return (await getJson(`https://api.lever.co/v0/postings/${slug}?mode=json`)).map((j: { text: string }) => j.text);
    case "breezy":
      return (await getJson(`https://${slug}.breezy.hr/json`)).map((j: { name: string }) => j.name);
    case "ashby":
      return (await getJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}`)).jobs.map((j: { title: string }) => j.title);
    case "greenhouse":
      return (await getJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`)).jobs.map((j: { title: string }) => j.title);
  }
}

export async function checkEmployers(jobs: RawJob[], now = new Date()): Promise<Checks> {
  const byEmployer = new Map<string, RawJob[]>();
  for (const j of jobs) {
    const slug = employerOf(j);
    if (slug && EMPLOYER_BOARDS[slug]) byEmployer.set(slug, [...(byEmployer.get(slug) ?? []), j]);
  }
  const out: Checks = {};
  // One at a time: Workable answers 429 to bursts.
  for (const [slug, list] of byEmployer) {
    const titles = await boardTitles(EMPLOYER_BOARDS[slug]).catch(() => undefined);
    for (const j of list) {
      const v = boardVerdict(j.title, titles);
      if (v !== "unknown") out[j.id] = { at: now.toISOString(), open: v === "open" };
    }
  }
  return out;
}

// Why a VA post shouldn't be shown, or null when it's fine.
export function closedReason(j: RawJob & { importedAt?: string }, checks: Checks, now = new Date()): string | null {
  const c = checks[j.id];
  if (closedTitle(j.title) || c?.open === false) return "VA post is closed";
  const age = (iso?: string) => (iso ? (now.getTime() - new Date(iso).getTime()) / DAY : Infinity);
  // An "open" answer only stays good while something keeps rechecking the post.
  if (c && (canCheckPage(j) || age(c.at) <= 14)) return null;
  // Himalayas posts nobody can confirm. Where the employer could be checked, about 9 in 10 were still open within a month
  // and only half after that.
  if (employerOf(j) && age(j.postedAt) > 30) return "VA post too old to confirm it's open";
  // JobStreet takes posts down after 30 days. Its cards rarely carry a date, so count from when we last saw the post.
  if (/jobstreet\.com/.test(j.url) && age(j.postedAt ?? j.importedAt) > 14) return "VA post too old to confirm it's open";
  return null;
}

// Posts to look at next: the ones checked longest ago (or never), best-scoring first, since she sees those first.
export function nextToCheck<T extends RawJob & { score: number }>(jobs: T[], checks: Checks, limit: number): T[] {
  return jobs
    .filter(canCheckPage)
    .sort((a, b) => (checks[a.id]?.at ?? "").slice(0, 10).localeCompare((checks[b.id]?.at ?? "").slice(0, 10)) || b.score - a.score)
    .slice(0, limit);
}

// Old verdicts are dropped so the file stays small; closed ones are kept long enough to outlive the import itself.
export function mergeChecks(old: Checks, fresh: Checks, now = new Date()): Checks {
  return Object.fromEntries(Object.entries({ ...old, ...fresh }).filter(([, c]) => now.getTime() - new Date(c.at).getTime() < 90 * DAY));
}
