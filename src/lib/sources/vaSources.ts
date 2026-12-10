import type { RawJob } from "../types.ts";
import { VA_TITLE_RE } from "../va.ts";
import { himalayasSearch, remotiveSearch } from "./remoteBoards.ts";
import { workableSearch } from "./workable.ts";
import { kalibrrSearch } from "./kalibrr.ts";
import { stripHtml } from "./util.ts";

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
