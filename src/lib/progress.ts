// Application tracking and the light gamification on top of it (weekly goal, streak, badges).
// Everything is stored in the browser (localStorage) as a map of job id -> status entry.

export type StatusKind = "saved" | "applied" | "interview" | "offer" | "hidden";
export type StatusEntry = { s: StatusKind; at: string; appliedAt?: string };
export type Statuses = Record<string, StatusEntry>;

export const PIPELINE: StatusKind[] = ["saved", "applied", "interview", "offer"];
const APPLIED_OR_LATER = new Set<StatusKind>(["applied", "interview", "offer"]);

// Older versions stored plain strings ("saved"); keep reading them.
export function parseStatuses(json: string): Statuses {
  try {
    const raw = JSON.parse(json) as Record<string, StatusEntry | StatusKind>;
    const out: Statuses = {};
    for (const [id, v] of Object.entries(raw)) {
      if (typeof v === "string") out[id] = { s: v, at: "", appliedAt: APPLIED_OR_LATER.has(v) ? "" : undefined };
      else if (v && typeof v.s === "string") out[id] = v;
    }
    return out;
  } catch {
    return {};
  }
}

// Setting the same status again clears it (a toggle), except moving along the pipeline.
export function setStatus(all: Statuses, id: string, s: StatusKind | null, now: Date): Statuses {
  const next = { ...all };
  const cur = all[id];
  if (!s || cur?.s === s) {
    delete next[id];
    return next;
  }
  const at = now.toISOString();
  next[id] = { s, at, appliedAt: APPLIED_OR_LATER.has(s) ? (cur?.appliedAt || at) : undefined };
  return next;
}

// Posts leave the search results once they expire, so keep a copy of every job being tracked. Returns the copies to
// store: the freshest version of each tracked job, and none for jobs that were hidden or taken off the list.
export function keepCopies<T extends { id: string }>(all: Statuses, jobs: T[], kept: Record<string, T>): Record<string, T> {
  const live = new Map(jobs.map((j) => [j.id, j]));
  const out: Record<string, T> = {};
  for (const [id, e] of Object.entries(all)) {
    const copy = live.get(id) ?? kept[id];
    if (copy && e.s !== "hidden") out[id] = copy;
  }
  return out;
}

// Weeks start on Monday, local time.
export function weekStart(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x.getTime();
}

const appliedTimes = (all: Statuses) =>
  Object.values(all)
    .filter((e) => APPLIED_OR_LATER.has(e.s) && e.appliedAt)
    .map((e) => new Date(e.appliedAt!).getTime());

export function appliedThisWeek(all: Statuses, now: Date) {
  const start = weekStart(now);
  return appliedTimes(all).filter((t) => t >= start).length;
}

// Consecutive weeks (ending this week, or last week if this week has none yet) with at least one application.
export function streakWeeks(all: Statuses, now: Date) {
  const weeks = new Set(appliedTimes(all).map((t) => weekStart(new Date(t))));
  const WEEK = 7 * 86400000;
  let w = weekStart(now);
  if (!weeks.has(w)) w -= WEEK;
  let n = 0;
  while (weeks.has(w)) {
    n++;
    w -= WEEK;
  }
  return n;
}

export function pipelineCounts(all: Statuses) {
  const c: Record<StatusKind, number> = { saved: 0, applied: 0, interview: 0, offer: 0, hidden: 0 };
  for (const e of Object.values(all)) c[e.s]++;
  return c;
}

export type Badge = { id: string; label: string; icon: string; earned: boolean; hint: string };

export function badges(all: Statuses): Badge[] {
  const c = pipelineCounts(all);
  const applied = c.applied + c.interview + c.offer;
  return [
    { id: "first-save", label: "Scout", icon: "🔖", earned: c.saved + applied > 0, hint: "Save your first internship" },
    { id: "first-apply", label: "First shot", icon: "🚀", earned: applied >= 1, hint: "Mark your first application" },
    { id: "five-apply", label: "Momentum", icon: "🔥", earned: applied >= 5, hint: "Apply to 5 internships" },
    { id: "interview", label: "In the room", icon: "🎤", earned: c.interview + c.offer >= 1, hint: "Land an interview" },
    { id: "offer", label: "OJT secured", icon: "🏆", earned: c.offer >= 1, hint: "Get an offer" },
  ];
}
