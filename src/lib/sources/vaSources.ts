import type { RawJob } from "../types.ts";
import { VA_TITLE_RE } from "../va.ts";
import { himalayasSearch, remotiveSearch } from "./remoteBoards.ts";
import { workableSearch } from "./workable.ts";
import { kalibrrSearch } from "./kalibrr.ts";
import { stripHtml, UA } from "./util.ts";
import { parseCard, type ImportedCard } from "./imported.ts";
import { ONLINEJOBS_SEARCHES } from "../bookmarklet.ts";

// Free sources of remote VA jobs open to the Philippines. Everything here is filtered by evaluateVa() in va.ts.
const isVaTitle = (t: string) => VA_TITLE_RE.test(t) || /\bassistant\b/i.test(t);

const VA_QUERIES = [
  "virtual assistant", "executive assistant", "admin assistant", "personal assistant", "customer support",
  "social media", "data entry", "bookkeeper", "gohighlevel", "automation", "appointment setter", "ecommerce assistant",
];

export async function fetchVaHimalayas() {
  return himalayasSearch(VA_QUERIES.map((q) => `q=${encodeURIComponent(q)}&country=Philippines`), (j) => isVaTitle(j.title), 4);
}

export async function fetchVaWorkable() {
  return workableSearch(
    [
      ...["virtual assistant", "executive assistant", "admin assistant", "customer support", "social media"].map((query) => ({ query, location: "Philippines" })),
      { query: "virtual assistant remote" },
    ],
    isVaTitle,
  );
}

export async function fetchVaKalibrr() {
  return kalibrrSearch(["virtual assistant", "work from home assistant", "remote executive assistant", "social media assistant", "customer support work from home"], 200);
}

export async function fetchVaRemotive() {
  return remotiveSearch(["assistant", "virtual assistant", "customer support", "social media"], (j) => isVaTitle(j.title));
}

// We Work Remotely publishes public RSS feeds per category (credited by linking each card to the original post).
const WWR_FEEDS = ["remote-customer-support-jobs", "remote-sales-and-marketing-jobs", "all-other-remote-jobs"];

export async function fetchWeWorkRemotely(): Promise<RawJob[]> {
  const out: RawJob[] = [];
  for (const feed of WWR_FEEDS) {
    let xml = "";
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 20000);
      const res = await fetch(`https://weworkremotely.com/categories/${feed}.rss`, {
        signal: ctrl.signal,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; InternshipRadar/1.0; personal job search)" },
      });
      clearTimeout(t);
      if (!res.ok) continue;
      xml = await res.text();
    } catch {
      continue;
    }
    for (const item of xml.match(/<item>[\s\S]*?<\/item>/g) ?? []) {
      const tag = (name: string) => decodeXml(item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? "");
      const full = tag("title"); // "Company: Job title"
      const i = full.indexOf(": ");
      const company = i > 0 ? full.slice(0, i) : "";
      const title = i > 0 ? full.slice(i + 2) : full;
      if (!isVaTitle(title)) continue;
      const region = tag("region") || "Anywhere in the World";
      const link = tag("link") || tag("guid");
      out.push({
        id: `wwr-${link.replace(/^https?:\/\/[^/]+\//, "")}`,
        source: "We Work Remotely",
        sourceTrust: "board",
        title,
        company,
        location: region,
        remote: true,
        url: link,
        postedAt: tag("pubDate") ? new Date(tag("pubDate")).toISOString() : undefined,
        description: stripHtml(tag("description")),
        employmentType: tag("type") || undefined,
        locationRestrictions: [region],
      });
    }
  }
  return out;
}

// One OnlineJobs.ph search page (30 posts). Same fields as the bookmark's reader in bookmarklet.ts, which runs in a
// browser and can use the DOM; here the page is plain text.
export function parseOnlineJobsPage(html: string): ImportedCard[] {
  const out: ImportedCard[] = [];
  for (const box of html.split(/class="jobpost-cat-box/).slice(1)) {
    const path = box.match(/href=["'](\/jobseekers\/job\/[^"'?#]+)/)?.[1];
    const h4 = box.match(/<h4[^>]*>([\s\S]*?)<\/h4>/)?.[1];
    if (!path || !h4) continue;
    const title = decodeXml(stripHtml(h4.replace(/<span[^>]*badge[\s\S]*?<\/span>/, ""))).replace(/\s+/g, " ");
    const employment = stripHtml(h4.match(/<span[^>]*badge[^>]*>([\s\S]*?)<\/span>/)?.[1]);
    const posted = box.match(/data-temp-2="(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)"/); // UTC
    const onsite = /hybrid|on-?site|office/i.test(title);
    out.push({
      url: "https://www.onlinejobs.ph" + path,
      text: title,
      structured: true,
      title,
      company: "Employer on OnlineJobs.ph",
      location: onsite ? title : "Remote (Philippines)",
      remote: !onsite,
      salary: stripHtml(box.match(/<dd[^>]*>([\s\S]*?)<\/dd>/)?.[1]) || undefined,
      employment: employment === "Any" ? "" : employment,
      postedAt: posted ? posted[1] + "T" + posted[2] + ".000Z" : undefined,
      description: stripHtml(box.match(/class="desc[^>]*>([\s\S]*?)<\/div>/)?.[1]).replace(/&#8230;|See More/g, "").replace(/\s+/g, " ").trim(),
      tags: [...box.matchAll(/class=["']badge["'][^>]*>([^<]+)</g)].map((m) => decodeXml(m[1])),
      remoteCountries: ["Philippines"],
    });
  }
  return out;
}

// New OnlineJobs.ph posts since the last run. Results are newest first, so each search stops once half a page is already known.
export async function fetchNewOnlineJobs(known: Set<string>, budgetMs = 230000) {
  const start = Date.now();
  const found = new Map<string, RawJob>();
  let pages = 0;
  let failed = 0;
  for (const kw of ONLINEJOBS_SEARCHES) {
    for (let offset = 0; offset < 180; offset += 30) {
      if (Date.now() - start > budgetMs || (failed >= 5 && !pages)) return { jobs: [...found.values()], pages, failed };
      const t = Date.now();
      let cards: ImportedCard[] = [];
      try {
        const res = await fetch("https://www.onlinejobs.ph/jobseekers/jobsearch" + (offset ? "/" + offset : "") + "?jobkeyword=" + encodeURIComponent(kw), {
          headers: { "User-Agent": UA },
          signal: AbortSignal.timeout(15000),
          cache: "no-store",
        });
        if (res.ok) cards = parseOnlineJobsPage(await res.text());
      } catch {
        // counted below
      }
      if (cards.length) pages++;
      else failed++;
      for (const c of cards) {
        const job = known.has(c.url) ? null : parseCard(c);
        if (job) found.set(job.id, job);
      }
      await new Promise((r) => setTimeout(r, Math.max(0, 5000 - (Date.now() - t)))); // robots.txt: 5 seconds apart
      if (cards.length < 30 || cards.filter((c) => known.has(c.url)).length >= 15) break;
    }
  }
  return { jobs: [...found.values()], pages, failed };
}

function decodeXml(s: string) {
  return s
    .replace(/^<!\[CDATA\[|\]\]>$/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

export async function fetchAllVa(): Promise<{ name: string; jobs: RawJob[] }[]> {
  const runs: [string, () => Promise<RawJob[]>][] = [
    ["VA · Himalayas", fetchVaHimalayas],
    ["VA · Workable", fetchVaWorkable],
    ["VA · Kalibrr", fetchVaKalibrr],
    ["VA · Remotive", fetchVaRemotive],
    ["VA · We Work Remotely", fetchWeWorkRemotely],
  ];
  return Promise.all(runs.map(async ([name, fn]) => ({ name, jobs: await fn().catch(() => []) })));
}
