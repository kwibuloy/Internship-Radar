"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Job, Snapshot } from "@/lib/types.ts";
import type { WatchItem } from "@/lib/watchlist.ts";
import { useStored, writeStored } from "@/lib/useStored.ts";
import { useNow } from "@/lib/useNow.ts";
import { parseStatuses, setStatus, appliedThisWeek, streakWeeks, pipelineCounts, badges, type StatusKind, type Badge } from "@/lib/progress.ts";
import { ago, daysUntil } from "./ui/format.ts";
import Bento from "./ui/bento.tsx";
import JobCard from "./ui/job-card.tsx";
import JobSheet from "./ui/job-sheet.tsx";

type Tab = "summer-manila" | "remote-now" | "other" | "watch" | "mine";
type FilterKey = "ai" | "paid" | "ojt" | "closing" | "new" | "dev";

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: "summer-manila", label: "Summer", hint: "Summer 2027 · onsite or hybrid in Metro Manila. Check it covers 300+ hours and the company signs your MOA." },
  { id: "remote-now", label: "Remote", hint: "Before summer · fully remote and open to applicants in the Philippines." },
  { id: "other", label: "Other", hint: "Real openings that break one of your rules (e.g. onsite but starting in January)." },
  { id: "watch", label: "Soon", hint: "Strong programs that aren’t open yet. Check them when they usually open." },
  { id: "mine", label: "Mine", hint: "Everything you saved or applied to. Stored in this browser only." },
];
const FILTERS: { id: FilterKey; label: string; summerOnly?: boolean }[] = [
  { id: "ai", label: "AI/ML" },
  { id: "paid", label: "Paid" },
  { id: "ojt", label: "Counts for OJT", summerOnly: true },
  { id: "closing", label: "Closing ≤14d" },
  { id: "new", label: "New" },
  { id: "dev", label: "Dev roles only" },
];

export default function Radar({
  snapshot,
  watchlist,
  aiOn,
  needsKey,
  lastSync,
}: {
  snapshot: Snapshot | null;
  watchlist: WatchItem[];
  aiOn: boolean;
  needsKey: boolean;
  lastSync: string | null;
}) {
  const now = useNow(snapshot ? new Date(snapshot.generatedAt).getTime() : 0);
  const [tab, setTab] = useState<Tab>("summer-manila");
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<Set<FilterKey>>(new Set());
  const [showRisky, setShowRisky] = useState(false);
  const [sort, setSort] = useState<"score" | "deadline" | "new">("score");
  const [openJob, setOpenJob] = useState<Job | null>(null);
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<Badge | null>(null);

  const [statusJson, setStatusJson] = useStored("radar-status", "{}");
  const statuses = useMemo(() => parseStatuses(statusJson), [statusJson]);
  const [goalStr, setGoalStr] = useStored("radar-goal", "3");
  const goal = Math.max(1, Number(goalStr) || 3);

  const jobs = useMemo(() => snapshot?.jobs ?? [], [snapshot]);

  // "New" = first seen after the previous visit. The visit rolls over once per browser session.
  const [prevVisit] = useStored("radar-prev-visit", "");
  useEffect(() => {
    if (!snapshot || sessionStorage.getItem("radar-visit-rolled")) return;
    sessionStorage.setItem("radar-visit-rolled", "1");
    writeStored("radar-prev-visit", localStorage.getItem("radar-last-visit"));
    writeStored("radar-last-visit", new Date().toISOString());
  }, [snapshot]);
  const isNew = (j: Job) => !!prevVisit && !!j.firstSeen && j.firstSeen > prevVisit;

  function mark(id: string, s: StatusKind | null) {
    const before = new Set(badges(statuses).filter((b) => b.earned).map((b) => b.id));
    const next = setStatus(statuses, id, s, new Date());
    setStatusJson(JSON.stringify(next));
    // Several badges can unlock at once (first application also earns "Scout"); celebrate the biggest one.
    const unlocked = badges(next).filter((b) => b.earned && !before.has(b.id)).pop();
    if (unlocked) {
      setToast(unlocked);
      setTimeout(() => setToast(null), 3500);
    }
  }

  const visibleBase = (j: Job) => statuses[j.id]?.s !== "hidden" && (showRisky || j.credibility.level !== "low");

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { "summer-manila": 0, "remote-now": 0, other: 0, watch: watchlist.length, mine: 0 };
    for (const j of jobs) {
      if (visibleBase(j) && j.track !== "va") c[j.track]++;
      if (statuses[j.id] && statuses[j.id].s !== "hidden") c.mine++;
    }
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs, statuses, showRisky, watchlist.length]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let l = jobs.filter((j) => {
      if (tab === "mine") return !!statuses[j.id] && statuses[j.id].s !== "hidden";
      if (j.track !== tab || !visibleBase(j)) return false;
      if (filters.has("ai") && j.aiScore < 4) return false;
      if (filters.has("paid") && j.paid !== true) return false;
      if (filters.has("ojt") && j.ojt?.fit !== "yes") return false;
      if (filters.has("closing")) {
        const d = daysUntil(j.deadline, now);
        if (d === null || d > 14) return false;
      }
      if (filters.has("new") && !isNew(j)) return false;
      if (filters.has("dev") && j.flags?.itSupport) return false;
      if (needle && !`${j.title} ${j.company} ${j.location} ${j.description}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    if (sort === "deadline") l = [...l].sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
    if (sort === "new") l = [...l].sort((a, b) => (b.firstSeen ?? b.postedAt ?? "").localeCompare(a.firstSeen ?? a.postedAt ?? ""));
    return l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs, tab, q, filters, showRisky, sort, statuses, now, prevVisit]);

  const active = useMemo(() => jobs.filter((j) => visibleBase(j) && j.track !== "other" && j.track !== "va"), [jobs, statuses, showRisky]); // eslint-disable-line react-hooks/exhaustive-deps
  const [topPick, ...nextBest] = useMemo(
    () => active.filter((j) => !statuses[j.id] && j.credibility.level !== "low").sort((a, b) => b.score - a.score).slice(0, 4),
    [active, statuses],
  );
  const deadlines = useMemo(
    () =>
      active
        .filter((j) => {
          const d = daysUntil(j.deadline, now);
          return d !== null && d >= 0 && d <= 21;
        })
        .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""))
        .slice(0, 4),
    [active, now],
  );
  const newCount = useMemo(() => active.filter((j) => isNew(j) && !statuses[j.id]).length, [active, statuses, prevVisit]); // eslint-disable-line react-hooks/exhaustive-deps

  async function runNow() {
    let key = "";
    if (needsKey) {
      key = localStorage.getItem("radar-key") || window.prompt("Search key (SEARCH_KEY on Vercel):") || "";
      if (!key) return;
    }
    setRunning(true);
    setMsg("Searching every source… this takes about a minute.");
    try {
      const res = await fetch("/api/search", { method: "POST", headers: { "x-search-key": key } });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) localStorage.removeItem("radar-key");
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      if (key) localStorage.setItem("radar-key", key);
      if (data.cooldown) {
        setMsg(`Results are fresh (searched less than 10 minutes ago). Try again in ${data.minutes} min.`);
        return;
      }
      setMsg(`Done: ${data.kept} matches. Reloading…`);
      window.location.reload();
    } catch (e) {
      setMsg(`Search failed: ${(e as Error).message}`);
    } finally {
      setRunning(false);
    }
  }

  const activeTab = TABS.find((t) => t.id === tab)!;
  const topPicks = sort === "score" && tab !== "mine" ? list.filter((j) => j.score >= 55) : [];
  const rest = sort === "score" && tab !== "mine" ? list.filter((j) => j.score < 55) : list;
  // Clamped: the clock here is rounded to the minute, so a sync seconds ago could otherwise read "-1 days".
  const syncDays = lastSync ? Math.max(0, Math.floor((now - new Date(lastSync).getTime()) / 86400000)) : null;

  const cardProps = (j: Job) => ({
    j,
    status: statuses[j.id]?.s,
    isNew: isNew(j),
    now,
    onOpen: () => setOpenJob(j),
    onStatus: (s: StatusKind | null) => mark(j.id, s),
  });

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      {/* Large title header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-wide text-label-2">
            {snapshot ? `Updated ${ago(snapshot.generatedAt, now)} · daily at 6 AM` : "No results yet"} · {aiOn ? "AI review on" : "Keyword scoring"}
          </p>
          <h1 className="text-[34px] font-bold leading-[41px] tracking-tight">Internship Radar</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/va" className="flex h-11 items-center rounded-full bg-[#ffe1ef] px-4 text-[15px] font-semibold text-[#c2185b]">
            VA Garden
          </Link>
          <Link href="/import" className="flex h-11 items-center rounded-full bg-fill px-4 text-[15px] font-semibold text-tint">
            Sync boards{syncDays !== null && syncDays > 7 ? " ⚠︎" : ""}
          </Link>
          <button onClick={runNow} disabled={running} className="h-11 rounded-full bg-tint px-5 text-[15px] font-semibold text-white transition active:scale-[.97] disabled:opacity-50">
            {running ? "Searching…" : "⟳ Search now"}
          </button>
        </div>
      </header>
      {msg && <p className="mt-3 rounded-2xl bg-surface px-4 py-3 text-[15px] ring-1 ring-black/5 dark:ring-white/10">{msg}</p>}

      <div className="mt-6">
        <Bento
          now={now}
          topPick={topPick}
          nextBest={nextBest}
          onOpen={setOpenJob}
          weekly={appliedThisWeek(statuses, new Date(now))}
          goal={goal}
          setGoal={(n) => setGoalStr(String(n))}
          streak={streakWeeks(statuses, new Date(now))}
          newCount={newCount}
          onShowNew={() => {
            setFilters(new Set<FilterKey>(["new"]));
            document.getElementById("list")?.scrollIntoView({ behavior: "smooth" });
          }}
          deadlines={deadlines}
          pipeline={pipelineCounts(statuses)}
          badges={badges(statuses)}
          onShowMine={() => {
            setTab("mine");
            document.getElementById("list")?.scrollIntoView({ behavior: "smooth" });
          }}
          watch={watchlist}
          onShowWatch={() => {
            setTab("watch");
            document.getElementById("list")?.scrollIntoView({ behavior: "smooth" });
          }}
        />
      </div>

      {/* Sticky segmented control + filters */}
      <div id="list" className="sticky top-0 z-20 -mx-4 mt-8 bg-background/80 px-4 pb-3 pt-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="grid grid-cols-5 gap-1 rounded-[12px] bg-fill p-1" role="tablist" aria-label="Lists">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex h-11 flex-col items-center justify-center rounded-[9px] text-[13px] font-semibold leading-tight sm:flex-row sm:gap-1 sm:text-[15px] transition duration-300 ease-ios ${tab === t.id ? "bg-surface shadow-sm" : "text-label-2"}`}
            >
              {t.label}
              <span className="text-[11px] font-medium text-label-2 tabular-nums sm:text-[13px]">{counts[t.id]}</span>
            </button>
          ))}
        </div>
        {tab !== "watch" && (
          <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search"
              aria-label="Search listings"
              className="h-9 w-40 shrink-0 rounded-[10px] bg-fill px-3 text-[15px] placeholder:text-label-2 sm:w-56"
            />
            {FILTERS.filter((f) => !f.summerOnly || tab === "summer-manila").map((f) => {
              const on = filters.has(f.id);
              return (
                <button
                  key={f.id}
                  aria-pressed={on}
                  onClick={() => {
                    const next = new Set(filters);
                    if (on) next.delete(f.id);
                    else next.add(f.id);
                    setFilters(next);
                  }}
                  className={`h-9 shrink-0 rounded-full px-3.5 text-[15px] font-medium transition ${on ? "bg-tint text-white" : "bg-fill text-label"}`}
                >
                  {f.label}
                </button>
              );
            })}
            <button
              aria-pressed={showRisky}
              onClick={() => setShowRisky(!showRisky)}
              className={`h-9 shrink-0 rounded-full px-3.5 text-[15px] font-medium ${showRisky ? "bg-bad text-white" : "bg-fill text-label-2"}`}
            >
              Show risky
            </button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              aria-label="Sort"
              className="h-9 shrink-0 rounded-full bg-fill px-3 text-[15px] font-medium"
            >
              <option value="score">Best fit</option>
              <option value="deadline">Deadline</option>
              <option value="new">Newest</option>
            </select>
          </div>
        )}
      </div>
      <p className="mt-1 text-[13px] text-label-2">{activeTab.hint}</p>

      <section className="mt-4">
        {tab === "watch" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {watchlist.map((w) => (
              <article key={w.company} className="rounded-2xl bg-surface p-4 ring-1 ring-black/5 dark:ring-white/10">
                <h3 className="text-[17px] font-semibold">{w.company}</h3>
                <p className="text-[15px] text-label-2">{w.program}</p>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
                  <dt className="text-label-2">Where</dt><dd>{w.where}</dd>
                  <dt className="text-label-2">Opens</dt><dd>{w.usuallyOpens}</dd>
                  <dt className="text-label-2">Last cycle</dt><dd>{w.lastCycle}</dd>
                </dl>
                <p className="mt-2 text-[13px]">{w.why}</p>
                <a href={w.link} target="_blank" rel="noreferrer" className="mt-2 inline-flex h-11 items-center text-[15px] font-semibold text-tint">Careers page ↗</a>
              </article>
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-separator p-10 text-center text-[15px] text-label-2">
            {snapshot ? (filters.size || q ? "Nothing matches these filters." : tab === "mine" ? "Save or mark jobs as applied and they’ll appear here." : "Nothing here right now.") : "No search has run yet. Tap Search now."}
          </div>
        ) : (
          <>
            {topPicks.length > 0 && (
              <>
                <h2 className="mb-2 text-[20px] font-bold">Top picks</h2>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{topPicks.map((j) => <JobCard key={j.id} {...cardProps(j)} />)}</div>
              </>
            )}
            {rest.length > 0 && (
              <>
                {topPicks.length > 0 && <h2 className="mb-2 mt-8 text-[20px] font-bold">More matches</h2>}
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{rest.map((j) => <JobCard key={j.id} {...cardProps(j)} />)}</div>
              </>
            )}
          </>
        )}
      </section>

      {snapshot && <SourcesFooter snapshot={snapshot} syncDays={syncDays} />}

      {openJob && (
        <JobSheet
          key={openJob.id}
          j={openJob}
          status={statuses[openJob.id]?.s}
          now={now}
          onStatus={(s) => mark(openJob.id, s)}
          onClose={() => setOpenJob(null)}
        />
      )}

      {toast && (
        <div role="status" className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div className="animate-pop-in flex items-center gap-3 rounded-full bg-label px-5 py-3 text-[15px] font-semibold text-background shadow-2xl">
            <span className="text-[22px]" aria-hidden>{toast.icon}</span>
            Badge unlocked: {toast.label}
          </div>
        </div>
      )}
    </main>
  );
}

function SourcesFooter({ snapshot, syncDays }: { snapshot: Snapshot; syncDays: number | null }) {
  const reasons = Object.entries(snapshot.rejectReasons ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 4);
  return (
    <footer className="mt-12 space-y-3 border-t border-separator pt-5 text-[13px] text-label-2">
      <div className="flex flex-wrap gap-2">
        {snapshot.sourceStats.map((s) => (
          <span key={s.source} className="flex items-center gap-1.5 rounded-full bg-fill px-2.5 py-1" title={s.error ?? s.warning ?? "Working"}>
            <span className={`h-2 w-2 rounded-full ${!s.ok ? "bg-bad" : s.warning ? "bg-warn" : "bg-good"}`} />
            {s.source} · {s.fetched}
          </span>
        ))}
      </div>
      <p>
        {snapshot.rejected} listings filtered out
        {reasons.length ? ` (mostly: ${reasons.map(([r, n]) => `${r} ${n}`).join(", ")})` : ""}.
        {syncDays === null ? " Prosple/JobStreet never synced." : ` Prosple/JobStreet last synced ${syncDays === 0 ? "today" : `${syncDays} days ago`}.`}{" "}
        <Link href="/import" className="font-semibold text-tint">Sync boards</Link>
      </p>
      {(snapshot.sourceErrors?.length ?? 0) > 0 && <p>Company sites that failed this run: {snapshot.sourceErrors!.map((e) => e.split(":")[0]).join(", ")}.</p>}
      <p>Credibility is a guide, not a guarantee. Never pay a fee to apply, and don’t send IDs or bank details before a real interview.</p>
    </footer>
  );
}
