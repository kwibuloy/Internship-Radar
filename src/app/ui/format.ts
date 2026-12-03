import type { Job } from "@/lib/types.ts";

const DAY = 86400000;

export const daysUntil = (iso: string | undefined, now: number) => (iso ? Math.ceil((new Date(iso).getTime() - now) / DAY) : null);

export function ago(iso: string | undefined, now: number) {
  if (!iso) return "";
  const d = Math.round((now - new Date(iso).getTime()) / DAY);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d}d ago`;
}

export const shortLoc = (s: string) => (s.length > 48 ? s.slice(0, 45) + "…" : s);

export type Chip = { label: string; tone: "good" | "warn" | "bad" | "ai" | "neutral" | "tint" };

// At most three chips per card, in order of what decides "apply now?": deadline, pay (only when known), AI, OJT.
export function cardChips(j: Job, now: number): Chip[] {
  const chips: Chip[] = [];
  const d = daysUntil(j.deadline, now);
  if (d !== null && d <= 30) chips.push({ label: d <= 0 ? "Closes today" : `Closes in ${d}d`, tone: d <= 7 ? "warn" : "neutral" });
  if (j.paid === true) chips.push({ label: j.salary ? shortPay(j.salary) : "Paid", tone: "good" });
  if (j.paid === false) chips.push({ label: "Unpaid", tone: "neutral" });
  if (j.aiScore >= 6) chips.push({ label: "AI/ML", tone: "ai" });
  if (j.track === "summer-manila" && j.ojt?.fit === "yes") chips.push({ label: "OJT ✓", tone: "tint" });
  if (j.track === "summer-manila" && j.ojt?.fit === "no") chips.push({ label: "Too short for OJT", tone: "bad" });
  if (j.credibility.level === "low") chips.unshift({ label: "Be careful", tone: "bad" });
  return chips.slice(0, 3);
}

function shortPay(s: string) {
  return s.length > 22 ? "Paid" : s.replace(/\s*\/\s*/g, "/");
}

// The most useful single line of "why", skipping the location line (already shown under the title).
export function headline(j: Job) {
  if (j.aiSummary) return j.aiSummary;
  return j.why.find((w) => !/in Metro Manila|open to applicants in the Philippines/.test(w)) ?? j.why[0] ?? "";
}

export const toneClass: Record<Chip["tone"], string> = {
  good: "bg-good/15 text-good",
  warn: "bg-warn/15 text-warn",
  bad: "bg-bad/15 text-bad",
  ai: "bg-ai/15 text-ai",
  tint: "bg-tint/15 text-tint",
  neutral: "bg-fill text-label-2",
};
