import type { RawJob } from "../types.ts";

// Listings sent in from a browser (the "Send to Radar" bookmarklet, or Claude reading pages in its browser).
// Used for boards that block automated access but are fine to read as a normal visitor:
// Prosple, JobStreet, LinkedIn and Indeed.
export type ImportedCard = {
  url: string;
  text: string; // card text, parts separated by " | "
  title?: string;
  company?: string;
  location?: string;
  site?: string;
  // Structured fields, sent when the board exposes its data (Prosple's embedded page data).
  structured?: boolean;
  remote?: boolean;
  hybrid?: boolean;
  deadline?: string;
  salary?: string;
  start?: string;
  applyUrl?: string;
  description?: string;
  remoteCountries?: string[];
  postedAt?: string;
  employment?: string; // "Full Time", "Part Time", "Gig"…
  tags?: string[];
};

// The bookmarklet runs on these boards. Imports sent without a key must come from one of them and
// only carry links back to the same board, so a stranger can't inject arbitrary listings or links.
export const IMPORT_ORIGINS: Record<string, RegExp> = {
  "https://ph.prosple.com": /^https:\/\/ph\.prosple\.com\//,
  "https://ph.jobstreet.com": /^https:\/\/ph\.jobstreet\.com\//,
  "https://www.linkedin.com": /^https:\/\/www\.linkedin\.com\/jobs\//,
  "https://ph.indeed.com": /^https:\/\/ph\.indeed\.com\//,
  "https://www.onlinejobs.ph": /^https:\/\/www\.onlinejobs\.ph\/jobseekers\/job\//,
};

function parseStructured(card: ImportedCard, site: string): RawJob | null {
  if (!card.title || !card.company) return null;
  const description = [
    `${card.title} at ${card.company}.`,
    card.start ? `Start date: ${card.start}.` : "",
    card.salary ? `Pay: ${card.salary}.` : "",
    card.applyUrl ? `Apply on the employer's site: ${card.applyUrl}` : "",
    card.description ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    id: `import-${site.toLowerCase()}-${card.url.replace(/^https?:\/\/[^/]+\//, "").replace(/[?#].*$/, "")}`,
    source: `${site} (browser import)`,
    sourceTrust: "board",
    title: card.title.trim(),
    company: card.company.trim(),
    location: card.location || (card.remote ? "Remote" : ""),
    remote: !!card.remote,
    hybrid: !!card.hybrid,
    url: card.url,
    deadline: card.deadline,
    salary: card.salary,
    postedAt: card.postedAt,
    employmentType: card.employment,
    tags: card.tags,
    description: description.slice(0, 4000),
    locationRestrictions: card.remote ? (card.remoteCountries?.length ? card.remoteCountries : ["Philippines"]) : [],
  };
}

export type ImportedJob = RawJob & { importedAt: string };

const SITE_NAMES: [RegExp, string][] = [
  [/prosple\.com/, "Prosple"],
  [/jobstreet\.com/, "JobStreet"],
  [/linkedin\.com/, "LinkedIn"],
  [/indeed\.com/, "Indeed"],
  [/glassdoor\./, "Glassdoor"],
  [/onlinejobs\.ph/, "OnlineJobs.ph"],
];

const siteOf = (url: string) => SITE_NAMES.find(([re]) => re.test(url))?.[1] ?? new URL(url).hostname.replace(/^www\./, "");

function addDuration(now: Date, n: number, unit: string) {
  const d = new Date(now);
  if (/day/.test(unit)) d.setDate(d.getDate() + n);
  else if (/week/.test(unit)) d.setDate(d.getDate() + 7 * n);
  else if (/month/.test(unit)) d.setMonth(d.getMonth() + n);
  else if (/hour/.test(unit)) d.setHours(d.getHours() + n);
  return d.toISOString();
}

const SALARY_RE = /\b(PHP|₱|USD|\$|SGD|AUD|EUR|GBP)\s?[\d.,]+k?(\s?-\s?[\d.,]+k?)?\s?\/\s?(hour|day|week|month|year)|unpaid|paid internship/i;
const CLOSING_RE = /closing in (\d+|an?|one) (hour|day|week|month)s?/i;
const STAT_RE = /^\d(\.\d)?$/; // employer rating like "4.8"
const NOISE_RE = /^(apply on employer site|new|\+\d+ more|easy apply|actively hiring|be an early applicant|promoted)$/i;

export function parseCard(card: ImportedCard, now = new Date()): RawJob | null {
  const site = card.site || siteOf(card.url);
  if (card.structured) return parseStructured(card, site);
  const parts = card.text.split(/\s*\|\s*/).map((p) => p.trim()).filter(Boolean);
  let company = card.company?.trim();
  let title = card.title?.trim();
  let location = card.location?.trim();
  let remote = false;
  let hybrid = false;
  let deadline: string | undefined;
  let salary: string | undefined;
  let start: string | undefined;
  let opening = false;

  const rest: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    // Skip the pieces that are the title or company when the card gave them separately.
    if ((title && title.includes(p)) || (company && p === company)) continue;
    if (STAT_RE.test(p) || NOISE_RE.test(p)) continue;
    const close = p.match(CLOSING_RE);
    if (close) {
      const n = /^\d+$/.test(close[1]) ? Number(close[1]) : 1;
      deadline = addDuration(now, n, close[2].toLowerCase());
      continue;
    }
    if (/^opening in /i.test(p)) {
      opening = true;
      continue;
    }
    if (/^remote$/i.test(p) || /work from home|wfh/i.test(p)) {
      remote = true;
      continue;
    }
    if (/^hybrid$/i.test(p)) {
      hybrid = true;
      continue;
    }
    if (/^on-?site$/i.test(p)) continue;
    if (/^start date$/i.test(p)) {
      start = parts[i + 1];
      i++;
      continue;
    }
    if (/^hiring students from$/i.test(p)) break;
    if (SALARY_RE.test(p) && !salary) {
      salary = p;
      continue;
    }
    rest.push(p);
  }
  // Prosple-style cards: company first, then title, then location.
  if (!company) company = rest.shift();
  if (!title) title = rest.shift();
  if (!location) location = rest.find((p) => !p.startsWith("+") && p.length < 80) ?? "";
  if (!title || !company) return null;
  if (/remote/i.test(location ?? "")) remote = true;
  if (/hybrid/i.test(location ?? "")) hybrid = true;

  const extra = rest.filter((p) => p !== location).join(". ");
  return {
    id: `import-${site.toLowerCase()}-${card.url.replace(/^https?:\/\/[^/]+\//, "").replace(/[?#].*$/, "")}`,
    source: `${site} (browser import)`,
    sourceTrust: "board",
    title,
    company,
    location: location || (remote ? "Remote" : ""),
    remote,
    hybrid,
    url: card.url,
    deadline,
    salary,
    description: [
      `${title} at ${company}.`,
      start ? `Start date: ${start}.` : "",
      opening ? "Applications not open yet." : "",
      salary ? `Pay: ${salary}.` : "",
      extra,
    ]
      .filter(Boolean)
      .join(" "),
    // Board listings for the Philippines are open to applicants here even when the card says "Remote".
    locationRestrictions: remote ? ["Philippines"] : [],
  };
}

export function mergeImports(existing: ImportedJob[], incoming: RawJob[], now = new Date()): ImportedJob[] {
  const byId = new Map(existing.map((j) => [j.id, j]));
  for (const j of incoming) byId.set(j.id, { ...j, importedAt: now.toISOString() });
  // Drop listings past their deadline, or 45 days after they were last seen.
  const cutoff = now.getTime() - 45 * 86400000;
  return [...byId.values()].filter(
    (j) => (!j.deadline || new Date(j.deadline) >= now) && new Date(j.importedAt).getTime() >= cutoff,
  );
}
