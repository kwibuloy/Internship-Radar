import type { Job, OjtFit, RawJob, Track } from "./types.ts";
import { profile } from "./profile.ts";
import { INTERN_RE } from "./sources/util.ts";

const lc = (s?: string) => (s ?? "").toLowerCase();
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

// Whole-word / whole-phrase matching. Plain substring checks made "rag" fire on "encouraged", "ml" on "html"
// and "prompt" on "promptly", which inflated the AI score of ordinary web jobs.
const wordRe = (term: string) => new RegExp(`(^|[^a-z0-9])${escapeRe(term)}([^a-z0-9]|$)`, "i");
const AI_TERMS = profile.aiTerms.map((t) => [t, wordRe(t)] as const);
const DEV_TERMS = profile.devTerms.map((t) => [t, wordRe(t)] as const);
const SKILL_TERMS = profile.skills.map((t) => [t, wordRe(t)] as const);
const found = (text: string, terms: readonly (readonly [string, RegExp])[]) => terms.filter(([, re]) => re.test(text)).map(([t]) => t);

const NON_TECH_TITLE =
  /\b(hr|human resources?|talent acquisition|recruit|people|marketing|sales|business development|account(ing|ant)?|finance|audit|legal|admin|administrative|customer|logistics|procurement|purchasing|operations intern|warehouse|retail|hospitality|nurs|teacher|tutor|content writer|copywrit|social media|graphic|creative|events?|industrial engineering|civil|mechanical|chemical|electrical engineering|architect(ure)? intern|pr intern|public relations|law|treasury|tax|actuarial|payroll|merchandis|fashion|culinary|hotel|real estate|insurance agent|financial advisor|brand|community)\b/i;
// Clerical roles that contain a tech-sounding word ("data") but aren't tech work.
const CLERICAL_TITLE = /\b(data entry|encoder|encoding|data encoder|typist|transcription)\b/i;
// Tech, but support/hardware work rather than development. Kept, ranked lower, and labelled.
const IT_SUPPORT_TITLE = /\b(help ?desk|service desk|it support|technical support|desktop support|technician|hardware|game ?play tester|it operations)\b/i;
const DEV_TITLE = /\b(ai|ml|machine learning|data|software|developer|dev|engineer(ing)?|programmer|full[- ]?stack|back[- ]?end|front[- ]?end|web|mobile|app|cloud|devops|qa|automation|analytics|llm|genai)\b/i;

const TECH_TITLE =
  /\b(ai|a\.i\.|ml|machine learning|data|software|developer|dev|engineer(ing)?|programmer|programming|full[- ]?stack|back[- ]?end|front[- ]?end|web|mobile|app|devops|cloud|it|ict|information technology|cyber\w*|security|qa|test(ing|er)?|automation|computer|tech\w*|analytics|llm|genai|nlp|vision|robotics|system(s)?|sysadmin|infrastructure|sre|platform|database|product engineer|network(ing)?|ux|ui)\b/i;

export const EXCLUDED = new RegExp(`\\b(${profile.excludedCountries.join("|")})\\b`, "i");
export const PH_OK = /philippin|\bph\b|asia|apac|\bsea\b|southeast|anywhere|worldwide|global|international|gmt\+8|utc\+8|all countries/i;
// "Must be authorized to work in the US", "US citizens only", "must reside in Canada"…
export const WORK_AUTH_RE =
  /(authori[sz]ed to work in|eligib\w* to work in|work authori[sz]ation (in|for)|must (reside|be located|be based|live) in|citizens? only|citizenship required|security clearance)(.{0,80})/i;

// Severe signs mark a listing as "Be careful" on their own. Minor ones are only shown as notes
// unless three or more pile up, because plenty of small real companies trip one of them.
export const SEVERE_FLAGS: [RegExp, string][] = [
  [/(training|registration|processing|placement|application|onboarding|starter kit)\s+fee/i, "Asks for a fee"],
  [/\b(pay|deposit|send)\b.{0,40}\b(fee|deposit|payment)\b.{0,30}\b(before|to start|to join|upfront)/i, "Asks you to pay before starting"],
  [/(bank account|card number|sss|tin|passport|valid id).{0,60}(before|prior to).{0,20}(interview|offer|hiring)/i, "Asks for IDs or bank details before an interview"],
  [/\b(forex|binary option|trading signals?|mlm|network marketing|direct selling|be your own boss|unlimited (income|earning)|passive income)\b/i, "Forex/MLM-style wording"],
];
export const MINOR_FLAGS: [RegExp, string][] = [
  [/telegram|whats\s?app|viber|wechat|signal app/i, "Mentions contact via a chat app"],
  [/commission[- ]only|no basic pay/i, "Commission-only pay"],
  [/@(gmail|yahoo|outlook|hotmail|ymail)\.com/i, "Uses a free email address for applications"],
  [/no interview|hired immediately|instant hiring|guaranteed (job|income)/i, "Promises hiring with no interview"],
  [/earn (up to )?\$?\d{3,}.{0,15}(per|a) (day|week)/i, "Pay claims look too good"],
];

const PAID_RE = /\b(allowance|stipend|paid internship|paid intern|compensation|salary|honorarium|per hour|\/hr|php\s?\d|₱\s?\d|usd\s?\d|\$\d)/i;
const UNPAID_RE = /\b(unpaid|no allowance|without allowance|volunteer(ing)? basis|no compensation)\b/i;
const OJT_RE = /\b(ojt|on[- ]the[- ]job training|practicum|academic (credit|requirement)|school requirement|moa|memorandum of agreement|required hours|internship hours|endorsement letter)\b/i;
const ASAP_RE = /\b(asap|immediate(ly)?|start (right )?away|urgent(ly)? hiring)\b/i;
const NIGHT_RE = /\b(night shift|graveyard|nightshift|us shift|overnight shift)\b/i;
const EARLY_RE = /\b(january|february|q1)\b.{0,25}\b(start|2027)\b|\[(january|february)\b|\bq1 2027\b|\bstart(s|ing)? (in )?(january|february|december)\b/i;
const SUMMER_TITLE_RE = /\b(summer|april|may|june)\b/i;
const SUMMER_RE = /\b(summer|2027|april|may 2027|june 2027|march 2027)\b/i;
const REMOTE_TITLE_RE = /\b(remote|work from home|wfh)\b/i;

function isInternship(j: RawJob) {
  return INTERN_RE.test(j.title) || /intern/i.test(j.employmentType ?? "");
}

// A remote job is open to the Philippines when its restriction list is empty, says "Remote" and nothing else,
// or names the Philippines/Asia/worldwide. "Remote - US" or "Remote (Canada)" is not.
export function remoteOpenToPH(restrictions: string) {
  const rest = restrictions.replace(/\b(remote|telecommute|work from home|wfh|fully|hybrid)\b/gi, "").replace(/[^a-z]+/gi, "");
  return !rest || PH_OK.test(restrictions);
}

function classifyTrack(j: RawJob, text: string): { track: Track | null; why: string[] } {
  const loc = lc(j.location);
  const remoteish = j.remote || /\bremote|work from home|wfh|anywhere\b/.test(loc) || REMOTE_TITLE_RE.test(j.title);
  const inManila = profile.metroManila.some((c) => loc.includes(c));
  const inPH = inManila || /philippin/.test(loc) || lc(j.country).includes("philippin");

  if (remoteish) {
    // Official boards rarely list eligible countries, so the listed locations are treated as the restriction.
    const fromLocation = j.sourceTrust === "official" ? j.location : "";
    const restrictions = ((j.locationRestrictions ?? []).join(" ") || fromLocation).trim();
    if (!inPH && !remoteOpenToPH(restrictions)) return { track: null, why: [`Remote but only for: ${restrictions}`] };
    const auth = text.match(WORK_AUTH_RE);
    if (auth && !PH_OK.test(auth[0]) && !/philippin/.test(auth[0])) return { track: null, why: ["Remote but requires work authorization elsewhere"] };
    return { track: "remote-now", why: ["Remote, open to applicants in the Philippines"] };
  }
  if (inManila) {
    if (EARLY_RE.test(`${j.title} ${text.slice(0, 1500)}`) && !SUMMER_TITLE_RE.test(j.title))
      return { track: "other", why: ["Onsite in Metro Manila but starts before summer 2027 (you wanted remote-only before summer)"] };
    return { track: "summer-manila", why: [`${j.hybrid ? "Hybrid" : "Onsite"} in Metro Manila`] };
  }
  if (inPH) return { track: null, why: ["Onsite outside Metro Manila"] };
  return { track: null, why: ["Onsite outside the Philippines"] };
}

// Reads hours or weeks from the posting to tell whether it can cover the school's OJT hours.
export function ojtFit(text: string): OjtFit {
  const need = profile.ojtHoursRequired;
  const hoursMatch = [...text.matchAll(/(\d{3,4})\s*\+?\s*(?:hours|hrs)\b/gi)].map((m) => Number(m[1])).filter((n) => n >= 80 && n <= 2000);
  const weeksMatch = text.match(/(\d{1,2})[- ]?weeks?\b/i);
  const monthsMatch = text.match(/(\d{1,2})[- ]?months?\b/i);
  const hours = hoursMatch.length ? Math.max(...hoursMatch) : undefined;
  if (hours !== undefined)
    return hours >= need
      ? { fit: "yes", hours, note: `${hours} hours, covers your ${need}` }
      : { fit: "no", hours, note: `Only ${hours} hours; you need ${need}` };
  const est = weeksMatch ? Number(weeksMatch[1]) * 40 : monthsMatch ? Number(monthsMatch[1]) * 160 : undefined;
  if (est !== undefined && est >= 80 && est <= 2000)
    return est >= need
      ? { fit: "yes", hours: est, note: `About ${est} hours (full time), covers your ${need}` }
      : { fit: "no", hours: est, note: `About ${est} hours; you need ${need}` };
  if (OJT_RE.test(text)) return { fit: "yes", note: "Mentions OJT / academic credit; confirm hours and MOA" };
  return { fit: "unknown", note: `Hours not stated; ask if it covers ${need} hours and signs an MOA` };
}

export function evaluate(j: RawJob, now = new Date()): Job | { rejected: string } {
  const title = lc(j.title);
  const text = ` ${title} ${lc(j.description)} `;
  const all = `${text} ${lc(j.location)} ${lc(j.companyInfo?.hq)} ${lc(j.companyInfo?.description)}`;

  if (!isInternship(j)) return { rejected: "not an internship" };
  if (j.deadline && new Date(j.deadline) < now) return { rejected: "deadline passed" };
  if (!j.deadline && j.postedAt && now.getTime() - new Date(j.postedAt).getTime() > 1000 * 60 * 60 * 24 * 150)
    return { rejected: "posted over 5 months ago" };
  // Exclude jobs based in, or companies from, the Middle East. A remote job whose eligibility list merely
  // includes Middle Eastern countries alongside the Philippines is fine.
  const restr = (j.locationRestrictions ?? []).join(" ");
  const opensToPH = /philippin/i.test(restr) || /philippin/i.test(j.location);
  if (EXCLUDED.test(j.companyInfo?.hq ?? "") || (!opensToPH && EXCLUDED.test(`${j.location} ${restr}`)))
    return { rejected: "Middle East location/company" };

  if (CLERICAL_TITLE.test(j.title)) return { rejected: "not a tech role" };
  const techTitle = TECH_TITLE.test(j.title);
  if (!techTitle || (NON_TECH_TITLE.test(j.title) && !/\b(ai|ml|data|software|developer|engineer|automation|tech)\b/i.test(j.title)))
    return { rejected: "not a tech role" };

  const { track, why } = classifyTrack(j, text);
  if (!track) return { rejected: why[0] };

  // Relevance (whole-word matches only)
  const aiInTitle = found(title, AI_TERMS);
  const aiInText = found(text, AI_TERMS);
  const devHits = found(text, DEV_TERMS).length;
  // Without an AI word in the title, the description alone (often company boilerplate) can only make it "some AI".
  const aiScore = Math.min(10, aiInTitle.length * 4 + Math.min(aiInTitle.length ? 6 : 4, aiInText.length));
  const devScore = Math.min(10, (TECH_TITLE.test(j.title) ? 3 : 0) + Math.min(7, devHits));
  const matchedSkills = found(text, SKILL_TERMS);
  const lowInfo = (j.description ?? "").length < 400;
  const itSupport = IT_SUPPORT_TITLE.test(j.title) && !/\b(software|developer|engineer|programmer|data|ai|ml)\b/i.test(j.title);

  // Pay
  let paid: boolean | null = null;
  if (UNPAID_RE.test(text)) paid = false;
  else if (j.salary || PAID_RE.test(text)) paid = true;
  else if (j.companyInfo?.paysInterns) {
    paid = true;
    why.push(`${j.company}'s intern programs are paid`);
  }

  // Credibility
  const reasons: string[] = [];
  const severe = SEVERE_FLAGS.filter(([re]) => re.test(all)).map(([, m]) => m);
  const minor = MINOR_FLAGS.filter(([re]) => re.test(all)).map(([, m]) => m);
  if (j.sourceTrust === "official") reasons.push("Posted on the company's own hiring system");
  if (j.sourceTrust === "verified-board") reasons.push(`${j.source} marks this business as verified`);
  if (j.companyInfo?.website) reasons.push("Established company with a public website");
  if ((j.companyInfo?.description ?? "").length > 200) reasons.push("Company has a full profile on the job board");
  // Official career sites sometimes refuse the details request; that says nothing about the job itself.
  // Browser imports only carry the listing card, so a short text there is expected.
  if (j.sourceTrust !== "official" && !j.source.includes("browser import") && (j.description ?? "").length < 200)
    minor.push("Very short job description");
  const redFlags = [...severe, ...minor];
  const level: "high" | "medium" | "low" =
    severe.length > 0 || minor.length >= 3
      ? "low"
      : (j.sourceTrust === "official" || j.sourceTrust === "verified-board") && minor.length <= 1
        ? "high"
        : "medium";

  const ojt = ojtFit(text);
  const nightShift = NIGHT_RE.test(text);
  const asap = ASAP_RE.test(text);

  // Score
  let score = 25;
  score += aiScore * 3.2; // up to 32
  score += devScore * 1.3; // up to 13
  score += Math.min(12, matchedSkills.length * 2);
  // Listings with only a title to go on (browser imports, refused details) get credit from the title,
  // so a "Software Engineer Intern" card isn't ranked like an IT help-desk card.
  if (lowInfo && DEV_TITLE.test(j.title)) score += 8;
  if (itSupport) {
    score -= 12;
    why.push("IT support role (less development work)");
  }
  if (paid === true) score += 8;
  if (paid === false) score -= 4;
  if (level === "high") score += 8;
  if (level === "low") score -= 25;
  if (track === "other") score -= 15;
  if (track === "summer-manila") {
    if (ojt.fit === "yes") score += 6;
    if (ojt.fit === "no") score -= 10;
    if (SUMMER_RE.test(text)) {
      score += 4;
      why.push("Mentions summer / 2027 timing");
    } else if (asap) {
      score -= 6;
      why.push("Wants someone ASAP; ask if a summer 2027 start works");
    }
  }
  if (nightShift) why.push("Night shift");
  const hq = lc(j.companyInfo?.hq);
  if (hq && profile.preferredCountries.some((c) => hq.includes(c))) score += 3;
  if (aiScore >= 6) why.push(`Strongly AI/ML-focused (${aiInTitle.concat(aiInText).filter((t, i, a) => a.indexOf(t) === i).slice(0, 4).join(", ")})`);
  else if (aiScore >= 3) why.push(`Some AI/ML work (${aiInText.slice(0, 3).join(", ")})`);
  if (matchedSkills.length) why.push(`Uses your skills: ${matchedSkills.slice(0, 6).join(", ")}`);

  return {
    ...j,
    track,
    score: Math.max(0, Math.min(100, Math.round(score))),
    aiScore,
    devScore,
    paid,
    credibility: { level, reasons, redFlags },
    matchedSkills,
    aiTermsFound: aiInTitle.concat(aiInText).filter((t, i, a) => a.indexOf(t) === i),
    why,
    ojt,
    flags: { nightShift, asap, lowInfo, itSupport },
  };
}
