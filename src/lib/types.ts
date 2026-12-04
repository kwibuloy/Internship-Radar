export type CompanyInfo = {
  description?: string;
  industry?: string;
  hq?: string; // HQ country
  website?: string;
  size?: string;
  verified?: boolean; // board says the business is verified
  logo?: string;
  notes?: string;
  paysInterns?: boolean; // the company's intern programs are known to be paid even when a posting doesn't say
};

export type RawJob = {
  id: string;
  source: string; // e.g. "Kalibrr", "Greenhouse", "Himalayas"
  sourceTrust: "official" | "verified-board" | "board"; // official = the company's own hiring system
  title: string;
  company: string;
  companyInfo?: CompanyInfo;
  location: string;
  country?: string;
  remote: boolean;
  hybrid?: boolean;
  url: string;
  postedAt?: string;
  deadline?: string;
  salary?: string;
  description: string; // plain text
  employmentType?: string;
  locationRestrictions?: string[]; // remote jobs: where applicants may live
};

export type Track = "summer-manila" | "remote-now" | "other";

// Whether the internship can count toward the school's OJT requirement (300 hours + MOA).
export type OjtFit = { fit: "yes" | "no" | "unknown"; hours?: number; note: string };

export type Job = RawJob & {
  track: Track;
  score: number; // 0-100 fit
  aiScore: number; // 0-10 how AI/ML-related
  devScore: number; // 0-10 how dev-related
  paid: boolean | null;
  credibility: { level: "high" | "medium" | "low"; reasons: string[]; redFlags: string[] };
  matchedSkills: string[];
  aiTermsFound?: string[]; // the AI words that matched, so the "AI/ML" tag can explain itself
  why: string[];
  ojt?: OjtFit;
  flags?: { nightShift?: boolean; asap?: boolean; lowInfo?: boolean; itSupport?: boolean };
  aiSummary?: string; // filled by the optional AI review step
  curated?: boolean;
  firstSeen?: string;
};

export type SourceStat = { source: string; fetched: number; ok: boolean; error?: string; warning?: string };

export type Snapshot = {
  generatedAt: string;
  jobs: Job[];
  sourceStats: SourceStat[];
  rejected: number;
  rejectReasons?: Record<string, number>; // why listings were filtered out, for spotting false negatives
  sourceErrors?: string[]; // per-company failures (e.g. one Workday board refusing)
  aiReviewed: number;
  aiCache?: Record<string, { id: string; keep: boolean; fit: number; aiRelated: number; credibility: "high" | "medium" | "low"; concerns: string[]; summary: string }>;
};
