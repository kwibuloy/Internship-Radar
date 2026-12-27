// Virtual-assistant (VA) jobs for the /va section. Different rules from the internships:
// remote only, paid only (any rate), full-time, part-time or project-based, any start date, ranked by pay and
// trustworthiness rather than by the CS profile. Tech/AI VA roles are kept separate from admin and marketing VA.
import type { Job, RawJob, VaInfo, VaKind } from "./types.ts";
import { EXCLUDED, MINOR_FLAGS, PH_OK, SEVERE_FLAGS, WORK_AUTH_RE, remoteOpenToPH } from "./filter.ts";

// Titles that are VA work. Kept to assistant/VA wording plus the specialist roles VA boards are full of.
export const VA_TITLE_RE =
  /\b(virtual assistant|va|executive assistant|personal assistant|admin(istrative)? assistant|remote assistant|operations assistant|marketing assistant|e-?commerce assistant|amazon (va|assistant|specialist)|shopify (va|assistant|specialist)|social media (assistant|manager|specialist|coordinator|moderator)|customer (support|service|success|care) (representative|specialist|associate|agent|rep|assistant)|chat (support|agent|specialist)|data entry|appointment setter|bookkeeper|bookkeeping|gohighlevel|go high level|ghl|automation (specialist|assistant|va)|zapier|no-?code (specialist|assistant)|community (manager|moderator)|content (assistant|moderator)|lead generation (specialist|assistant)|research assistant|inbox manager|calendar manager|project coordinator)\b/i;

// Assistant jobs that aren't VA work, or can't be done remotely.
const NOT_VA_RE =
  /\b(assistant professor|teaching assistant|teacher|nurse|nursing|dental|pharmacy|store|shop assistant|sales associate|assistant (store )?manager|lab(oratory)? assistant|warehouse|driver|physician|medical assistant \(onsite\)|caregiver|nanny|housekeep\w*|on-?site only)\b/i;

const UNPAID_RE = /\b(unpaid|volunteer|no (pay|salary|compensation)|equity[- ]only|commission[- ]only|for exposure)\b/i;
// Scams that target VA job seekers specifically, on top of the general credibility checks.
const VA_SCAM_FLAGS: [RegExp, string][] = [
  [/\b(task[- ]based (earning|income)|rating tasks|like and follow|prepaid tasks?|recharge (your|the) account|commission per task)\b/i, "Looks like a task scam"],
  [/\b(buy|purchase) (our|a|the) (course|training|kit|software) (before|to start|to get hired)\b/i, "Asks you to buy a course or kit"],
  [/\bcrypto (wallet|payment)s? (required|only)\b/i, "Crypto-only payment"],
];

const REMOTE_RE = /\b(remote|work from home|wfh|anywhere|home[- ]based|online)\b/i;
const ONSITE_RE = /\b(on-?site|in-office|office[- ]based|hybrid|reports? to (the )?office)\b/i;

// Title words decide first. Description words only count when they name specific tools, since generic words
// like "data", "web" or "content" appear in almost every posting and made bookkeepers look like marketers.
const TITLE_KINDS: [VaKind, RegExp][] = [
  ["tech", /\b(ai|a\.i\.|automation|zapier|make\.com|n8n|gohighlevel|go high level|ghl|crm|hubspot|salesforce|wordpress|webflow|shopify|technical|tech|it support|developer|web|website|data analyst|airtable|no-?code|chatgpt|systems)\b/i],
  ["marketing", /\b(social media|marketing|content|seo|canva|graphic|video|editor|copywrit\w*|ads|tiktok|instagram|youtube|community|influencer|brand|design|lead generation)\b/i],
  ["admin", /\b(executive|personal|admin\w*|bookkeep\w*|accounting|data entry|customer|support|appointment|inbox|calendar|research|project coordinator|operations|recruit\w*|e-?commerce|amazon)\b/i],
];
const TEXT_KINDS: [VaKind, RegExp][] = [
  ["tech", /\b(zapier|make\.com|n8n|gohighlevel|ghl|hubspot|salesforce|wordpress|webflow|shopify|chatgpt|openai|airtable|apps? script|api|apis|sql|no-?code|automations?)\b/gi],
  ["marketing", /\b(social media|seo|canva|graphic design|video editing|copywriting|facebook ads|google ads|tiktok|instagram|content calendar|email marketing)\b/gi],
];

// OnlineJobs.ph is a board for Filipino remote workers, so everything there counts as VA work ("any VA role").
// Elsewhere a title must read as VA work: the VA list above, or any other remote "assistant" role.
export function isVaRole(j: RawJob) {
  if (NOT_VA_RE.test(j.title)) return false;
  if (/onlinejobs\.ph/i.test(j.url)) return true;
  return VA_TITLE_RE.test(j.title) || /\bassistant\b/i.test(j.title);
}

export function vaKind(title: string, text: string): VaKind {
  // The title decides when it names the kind of work; otherwise specific tools in the description do.
  for (const [kind, re] of TITLE_KINDS) if (re.test(title)) return kind;
  const counts = TEXT_KINDS.map(([kind, re]) => [kind, (text.match(re) ?? []).length] as const).sort((a, b) => b[1] - a[1]);
  return counts[0][1] >= 3 ? counts[0][0] : "admin";
}

export function employment(j: RawJob, text: string): VaInfo["employment"] {
  const t = `${j.employmentType ?? ""} ${j.title} ${text.slice(0, 1500)}`.toLowerCase();
  if (/\b(project[- ]based|per project|freelance|contract(or)?|gig|one[- ]off|short[- ]term|per task|hourly contract)\b/.test(t)) return "project";
  if (/\bpart[- ]?time\b/.test(t)) return "part-time";
  if (/\bfull[- ]?time\b/.test(t)) return "full-time";
  return "unknown";
}

const PHP_PER_USD = 58;
const FX: Record<string, number> = {
  usd: 1, $: 1, php: 1 / PHP_PER_USD, "₱": 1 / PHP_PER_USD, p: 1 / PHP_PER_USD, sgd: 0.74, aud: 0.65, cad: 0.73,
  gbp: 1.27, "£": 1.27, eur: 1.08, "€": 1.08, nzd: 0.6, zar: 0.055, inr: 0.012, mxn: 0.058,
};
const CUR = "usd|\\$|php|₱|£|€|sgd|aud|cad|gbp|eur|nzd|zar|inr|mxn|p(?=\\d)";
const NUM = "(\\d+(?:\\.\\d+)?)\\s*(k)?";
const PAY_RE = new RegExp(`(${CUR})?[:\\s]*${NUM}\\+?\\s*(${CUR})?(?:\\s*(?:-|to|–)\\s*(?:${CUR})?\\s*${NUM})?`, "i");
const UNITS: [RegExp, string][] = [
  [/^(\s*\+?\s*(usd|php|aud|sgd|\$)?\s*)?(\/\s*per|\/|@\/per|per|an?|each)?\s*(hour|hr\b|hourly)/, "hour"],
  [/^(\s*\+?\s*(usd|php|aud|sgd|\$)?\s*)?(\/\s*per|\/|@\/per|per|an?|each)?\s*(day|daily)/, "day"],
  [/^(\s*\+?\s*(usd|php|aud|sgd|\$)?\s*)?(\/\s*per|\/|@\/per|per|an?|each)?\s*(week|weekly|wk)/, "week"],
  [/^(\s*\+?\s*(usd|php|aud|sgd|\$)?\s*)?(\/\s*per|\/|@\/per|per|an?|each)?\s*(month|monthly|mo\b)/, "month"],
  [/^(\s*\+?\s*(usd|php|aud|sgd|\$)?\s*)?(\/\s*per|\/|@\/per|per|an?|each)?\s*(year|yearly|annual|annum|yr\b)/, "year"],
];

// Turns free-text pay ("$4 - $6/hour", "$500 / month", "P30,000/monthly", "600AUD a month", "6.00", "800-1000")
// into an estimated US$/hour. The time unit is the one written right after the amount (so "$120/week ($3/hour)"
// is weekly). Without a currency, amounts are read the way Philippine boards write them: ≤50 is $/hour, up to
// 5,000 is $/month, and anything bigger is pesos.
export function payUsdHour(text: string | undefined): number | undefined {
  return payRange(text)?.usd;
}

// The same reading, keeping both ends of a range (in US$/hour) so the page can show "$8-15 an hour" as the post
// says instead of one made-up middle figure.
export function payRange(text: string | undefined): { usd: number; lo: number; hi: number } | undefined {
  if (!text) return undefined;
  const s = text.toLowerCase().replace(/(\d),\s?(?=\d{3}(?!\d))/g, "$1");
  const m = s.match(PAY_RE);
  if (!m) return undefined;
  let lo = Number(m[2]) * (m[3] ? 1000 : 1);
  const hi = m[5] ? Number(m[5]) * (m[6] ? 1000 : 1) : lo;
  if (!m[3] && m[6] && lo * 100 < hi) lo *= 1000; // "30-40k" means 30k-40k
  // A very wide range ("$1,000-12,000") says little; the lower end is the honest figure.
  const amount = hi > lo * 3 ? lo : (lo + hi) / 2;
  if (!amount) return undefined;
  const cur = (m[1] || m[4] || "").toLowerCase();
  const after = s.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 30);
  const unit = UNITS.find(([re]) => re.test(after))?.[1] ?? "";
  let rate = cur ? FX[cur] : undefined;
  let u = unit;
  if (!cur) rate = amount > 5000 ? 1 / PHP_PER_USD : 1; // e.g. "30-40k per month", "12,000 per month"
  if (!u && /commission|per (sale|lead|booking|appointment)/.test(s)) return undefined; // "$50 commission" isn't a wage
  if (!u) u = amount <= 50 ? "hour" : "month"; // "$8" or "6.00" alone means per hour
  if (rate === undefined) return undefined;
  const perHour = { hour: 1, day: 1 / 8, week: 1 / 40, month: 1 / 160, year: 1 / 2080, "": 1 / 160 }[u] ?? 1 / 160;
  const r2 = (n: number) => Math.round(n * rate! * perHour * 100) / 100;
  const usd = r2(amount);
  return usd > 0.3 && usd < 200 ? { usd, lo: r2(lo), hi: r2(hi) } : undefined;
}

export const PESOS_PER_USD = PHP_PER_USD;

function payFromText(text: string) {
  const m = text.match(/(?:usd|\$|php|₱)\s?\d[\d,.]*(?:\s?k)?(?:\s?(?:-|to|–)\s?(?:usd|\$|php|₱)?\s?\d[\d,.]*(?:\s?k)?)?\s?(?:\/|per|an?|each)\s?(?:hour|hr|month|mo|week|day|year)/i);
  return m?.[0];
}

export function evaluateVa(j: RawJob, now = new Date()): Job | { rejected: string } {
  const title = j.title.toLowerCase();
  const text = ` ${title} ${(j.description ?? "").toLowerCase()} ${(j.tags ?? []).join(" ").toLowerCase()} `;
  const all = `${text} ${(j.companyInfo?.description ?? "").toLowerCase()}`;

  if (!isVaRole(j)) return { rejected: "not a VA role" };
  if (j.deadline && new Date(j.deadline) < now) return { rejected: "deadline passed" };
  if (j.postedAt && now.getTime() - new Date(j.postedAt).getTime() > 1000 * 60 * 60 * 24 * 60) return { rejected: "VA post older than 60 days" };

  // Remote only.
  const remote = j.remote || REMOTE_RE.test(`${j.location} ${j.title}`);
  if (!remote || ONSITE_RE.test(j.title)) return { rejected: "VA role not fully remote" };
  const restrictions = ((j.locationRestrictions ?? []).join(" ") || (j.sourceTrust === "official" ? j.location : "")).trim();
  const inPH = /philippin/i.test(`${j.location} ${j.country ?? ""}`);
  if (!inPH && !remoteOpenToPH(restrictions)) return { rejected: "Remote but not open to the Philippines" };
  const auth = text.match(WORK_AUTH_RE);
  if (auth && !PH_OK.test(auth[0])) return { rejected: "Remote but requires work authorization elsewhere" };
  if (EXCLUDED.test(j.companyInfo?.hq ?? "") || (!/philippin/i.test(restrictions) && EXCLUDED.test(`${j.location} ${restrictions}`)))
    return { rejected: "Middle East location/company" };

  // Paid only.
  if (UNPAID_RE.test(text)) return { rejected: "unpaid VA role" };
  const payText = j.salary || payFromText(text);
  const usd = payUsdHour(payText);

  // Credibility: the general checks plus VA-specific scams.
  const severe = [...SEVERE_FLAGS, ...VA_SCAM_FLAGS].filter(([re]) => re.test(all)).map(([, m]) => m);
  const minor = MINOR_FLAGS.filter(([re]) => re.test(all)).map(([, m]) => m);
  const reasons: string[] = [];
  if (j.sourceTrust === "official") reasons.push("Posted on the company's own hiring system");
  if (j.sourceTrust === "verified-board") reasons.push(`${j.source} marks this business as verified`);
  if (j.companyInfo?.website) reasons.push("Company has a public website");
  if ((j.companyInfo?.description ?? "").length > 200) reasons.push("Company has a full profile on the job board");
  const level: Job["credibility"]["level"] =
    severe.length > 0 || minor.length >= 3 ? "low" : (j.sourceTrust === "official" || j.sourceTrust === "verified-board") && minor.length <= 1 ? "high" : "medium";

  const kind = vaKind(title, text);
  const emp = employment(j, text);
  const why: string[] = [];
  if (usd !== undefined) why.push(`About $${usd.toFixed(2)}/hour${payText ? ` (${payText.trim()})` : ""}`);
  else why.push("Pay not stated; ask before applying");
  if (emp !== "unknown") why.push(emp === "project" ? "Project-based / freelance" : emp === "part-time" ? "Part-time" : "Full-time");
  if (/philippin|filipino|\bph\b|pinoy/i.test(`${j.title} ${j.description.slice(0, 600)}`)) why.push("Looking for Filipino VAs");

  // Score: pay first, then trust and freshness.
  let score = 30;
  if (usd !== undefined) score += usd >= 8 ? 30 : usd >= 5 ? 23 : usd >= 3 ? 15 : 7;
  score += level === "high" ? 15 : level === "medium" ? 5 : -30;
  const age = j.postedAt ? (now.getTime() - new Date(j.postedAt).getTime()) / 86400000 : undefined;
  if (age !== undefined) score += age <= 3 ? 12 : age <= 7 ? 8 : age <= 21 ? 4 : 0;
  if (why.includes("Looking for Filipino VAs")) score += 5;
  if (j.companyInfo?.description || j.companyInfo?.website) score += 3;

  return {
    ...j,
    track: "va",
    score: Math.max(0, Math.min(100, Math.round(score))),
    aiScore: kind === "tech" ? 5 : 0,
    devScore: 0,
    paid: usd !== undefined || !!j.salary ? true : null,
    credibility: { level, reasons, redFlags: [...severe, ...minor] },
    matchedSkills: [],
    why,
    va: { kind, employment: emp, payUsdHour: usd, payText: payText?.trim() },
  };
}

// Who a post is for. "senior" posts (senior titles, or 3+ years asked) sink in her list; "beginner" ones say they
// train people or ask for no particular experience.
const SENIOR_TITLE = /\b(senior|sr\.?|lead|head of|director|manager|supervisor|elite|expert|principal|experienced|seasoned)\b/i;
const YEARS_RE = /\b(?:at least |minimum (?:of )?)?([1-9]|1\d)\s*\+?\s*(?:years?|yrs?)(?: of)?(?: \w+){0,3} experience/i;
const BEGINNER_RE = /no (?:prior |previous )?experience|entry[- ]level|beginners? (?:are )?welcome|fresh grad|newbies?|will train|training (?:is |will be )?provided|we(?:'ll| will) train/i;
export function vaLevel(title: string, description: string): "beginner" | "senior" | "any" {
  const years = Number(description.match(YEARS_RE)?.[1] ?? 0);
  if (SENIOR_TITLE.test(title) || years >= 3) return "senior";
  if (BEGINNER_RE.test(description) || !years) return "beginner";
  return "any";
}

// Working hours, from what the post says about time zones. "PST" alone usually means US Pacific on these boards.
const DAY_RE = /philippine (?:standard )?time|\bph time|manila time|\bpht\b|day ?shift|\baest\b|\baedt\b|australian? (?:business )?hours|sydney time|singapore time|\bsgt\b/i;
const NIGHT_RE = /night ?shift|graveyard|\bus (?:business )?hours|\b(?:est|edt|pst|pdt|cst|cdt|mst)\b|eastern time|pacific time|central time|us time ?zones?/i;
const FLEX_RE = /flexible (?:hours|schedule|time)|any time ?zone|your own (?:hours|schedule)|set your own/i;
export function vaShift(text: string): "day" | "night" | "flexible" | undefined {
  if (DAY_RE.test(text)) return "day";
  if (NIGHT_RE.test(text)) return "night";
  if (FLEX_RE.test(text)) return "flexible";
  return undefined;
}

// The same job posted again (same title, same opening text) shows once: the newest copy.
export function dropReposts<T extends { title: string; description: string; postedAt?: string; firstSeen?: string }>(jobs: T[]): T[] {
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const when = (j: T) => j.postedAt ?? j.firstSeen ?? "";
  const best = new Map<string, T>();
  for (const j of jobs) {
    const key = `${norm(j.title)}|${norm(j.description).slice(0, 200)}`;
    const had = best.get(key);
    if (!had || when(j) > when(had)) best.set(key, j);
  }
  const keep = new Set(best.values());
  return jobs.filter((j) => keep.has(j));
}
