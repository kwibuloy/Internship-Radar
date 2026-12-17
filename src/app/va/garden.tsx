"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { VaKind } from "@/lib/types.ts";
import { useStored, writeStored } from "@/lib/useStored.ts";
import { useNow } from "@/lib/useNow.ts";
import { keepCopies, parseStatuses, setStatus, type StatusEntry, type StatusKind } from "@/lib/progress.ts";
import { DOG, Sprite } from "./pixel.tsx";
import Hero from "./hero.tsx";
import JobCard, { KINDS, pay, type VaJob } from "./job-card.tsx";
import TalkingDog from "./talking-dog.tsx";
import JobSheet from "./job-sheet.tsx";

type Tab = "all" | VaKind | "saved";
type Filter = "part" | "full" | "pay5";

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All jobs" },
  { id: "tech", label: "Tech" },
  { id: "admin", label: "Office & support" },
  { id: "marketing", label: "Marketing" },
  { id: "saved", label: "My jobs" },
];
const FILTERS: { id: Filter; label: string }[] = [
  { id: "part", label: "Part-time" },
  { id: "full", label: "Full-time" },
  { id: "pay5", label: "$5+ an hour" },
];
const PAGE = 24;
const PETALS = [
  { left: "8%", dur: 14, delay: 0 },
  { left: "27%", dur: 19, delay: 6 },
  { left: "49%", dur: 16, delay: 11 },
  { left: "71%", dur: 21, delay: 3 },
  { left: "90%", dur: 17, delay: 8 },
];

function parseKept(json: string): Record<string, VaJob> {
  try {
    return JSON.parse(json) ?? {};
  } catch {
    return {};
  }
}

export default function Garden({ jobs: listed, generatedAt }: { jobs: VaJob[]; generatedAt: string | null }) {
  // Posts that turned out to be closed when she opened them.
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const jobs = useMemo(() => listed.filter((j) => !closed.has(j.id)), [listed, closed]);
  const now = useNow(generatedAt ? new Date(generatedAt).getTime() : 0);
  const [tab, setTab] = useState<Tab>("all");
  const [filters, setFilters] = useState<Set<Filter>>(new Set());
  const [byPay, setByPay] = useState(false);
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [openJob, setOpenJob] = useState<VaJob | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [onlyNew, setOnlyNew] = useState(false);
  const [undo, setUndo] = useState<{ job: VaJob; was?: StatusEntry; text: string } | null>(null);

  // Her own list, separate from the internship tracker.
  const [statusJson, setStatusJson] = useStored("va-status", "{}");
  const statuses = useMemo(() => parseStatuses(statusJson), [statusJson]);
  // Copies of her jobs, so they stay in My jobs after the post expires and leaves the search results.
  const [keptJson, setKeptJson] = useStored("va-kept", "{}");
  const kept = useMemo(() => parseKept(keptJson), [keptJson]);
  const live = useMemo(() => new Set(jobs.map((j) => j.id)), [jobs]);
  const gone = (j: VaJob) => jobs.length > 0 && !live.has(j.id); // with no data at all, we can't tell
  useEffect(() => {
    const next = JSON.stringify(keepCopies(statuses, openJob ? [openJob, ...jobs] : jobs, kept));
    if (next !== keptJson) setKeptJson(next);
  }, [statuses, jobs, openJob, kept, keptJson, setKeptJson]);
  // The list can be a day old, so the post is checked again the moment she opens it.
  const openId = openJob?.id;
  useEffect(() => {
    if (!openId) return;
    fetch("/api/check-open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: openId }) })
      .then((r) => r.json())
      .then((d) => d.open === false && setClosed((s) => new Set(s).add(openId)))
      .catch(() => {}); // no answer: she still has the link
  }, [openId]);
  const mine = useMemo(() => {
    const isMine = (id: string) => !!statuses[id] && statuses[id].s !== "hidden";
    return [...jobs, ...Object.values(kept).filter((j) => !live.has(j.id))].filter((j) => isMine(j.id));
  }, [jobs, kept, live, statuses]);
  const [prevVisit] = useStored("va-prev-visit", "");
  useEffect(() => {
    if (!generatedAt || sessionStorage.getItem("va-visit-rolled")) return;
    sessionStorage.setItem("va-visit-rolled", "1");
    writeStored("va-prev-visit", localStorage.getItem("va-last-visit"));
    writeStored("va-last-visit", new Date().toISOString());
  }, [generatedAt]);

  const isNew = (j: VaJob) => !!prevVisit && !!j.firstSeen && j.firstSeen > prevVisit;

  // Back to the first page whenever what she's looking at changes.
  const viewKey = `${tab}|${[...filters].join()}|${byPay}|${q}|${onlyNew}`;
  const [lastKey, setLastKey] = useState(viewKey);
  if (lastKey !== viewKey) {
    setLastKey(viewKey);
    setShown(PAGE);
  }

  function mark(job: VaJob, s: StatusKind | null) {
    // Hiding or un-marking a job can make it disappear (and forgets when she applied), so always offer a way back
    // in case she tapped by accident.
    const was = statuses[job.id];
    const text =
      s === "hidden" ? "Okay, I hid that one." : !s && was?.appliedAt ? "Okay, I unmarked it." : !s && (gone(job) || tab === "saved") ? "Okay, it’s off your list." : null;
    setUndo(text ? { job, was, text } : null);
    setStatusJson(JSON.stringify(setStatus(statuses, job.id, s, new Date())));
  }
  function takeBack({ job, was }: { job: VaJob; was?: StatusEntry }) {
    const next = { ...statuses };
    if (was) next[job.id] = was;
    else delete next[job.id];
    setKeptJson(JSON.stringify({ ...kept, [job.id]: job })); // first, or an expired job has nothing to show
    setStatusJson(JSON.stringify(next));
    setUndo(null);
  }
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 7000);
    return () => clearTimeout(t);
  }, [undo]);

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { all: 0, tech: 0, admin: 0, marketing: 0, saved: mine.length };
    for (const j of jobs) {
      const st = statuses[j.id]?.s;
      if (st === "hidden") continue;
      c.all++;
      c[j.va?.kind ?? "admin"]++;
    }
    return c;
  }, [jobs, statuses, mine]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const l = (tab === "saved" ? mine : jobs).filter((j) => {
      if (tab === "saved") return true;
      const st = statuses[j.id]?.s;
      if (st === "hidden") return false;
      if (tab !== "all" && (j.va?.kind ?? "admin") !== tab) return false;
      const t = j.va?.employment;
      if (filters.has("part") && !filters.has("full") && t !== "part-time" && t !== "project") return false;
      if (filters.has("full") && !filters.has("part") && t !== "full-time") return false;
      if (filters.has("pay5") && !((j.va?.payUsdHour ?? 0) >= 5)) return false;
      if (onlyNew && !isNew(j)) return false;
      if (needle && !`${j.title} ${j.company} ${j.description}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    return byPay ? [...l].sort((a, b) => (b.va?.payUsdHour ?? -1) - (a.va?.payUsdHour ?? -1)) : [...l].sort((a, b) => b.score - a.score);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs, mine, statuses, tab, filters, byPay, q, onlyNew, prevVisit]);

  const best = useMemo(() => jobs.filter((j) => !statuses[j.id]).sort((a, b) => b.score - a.score).slice(0, 3), [jobs, statuses]);
  const newCount = useMemo(() => jobs.filter((j) => isNew(j) && !statuses[j.id]).length, [jobs, statuses, prevVisit]); // eslint-disable-line react-hooks/exhaustive-deps

  // Highlight that slides behind the active tab.
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState({ x: 0, w: 0 });
  useEffect(() => {
    const el = tabRefs.current[tab];
    if (!el) return;
    // Watch the size: the first measure can run before the page is revealed or the font loads, and resizing moves tabs.
    const ro = new ResizeObserver(() => setPill({ x: el.offsetLeft, w: el.offsetWidth }));
    ro.observe(el);
    // On phones the tabs scroll sideways; bring the chosen one into view.
    const strip = el.closest("[data-strip]");
    strip?.scrollTo({ left: el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
    return () => ro.disconnect();
  }, [tab, counts]);

  async function lookForNewJobs() {
    setRunning(true);
    setMsg("Looking for new ones… give me about a minute.");
    try {
      const res = await fetch("/api/search", { method: "POST" });
      const data = await res.json();
      if (data.cooldown) {
        setMsg("These are already the newest ones. Check again in a bit.");
        return;
      }
      if (!res.ok) throw new Error();
      window.location.reload();
    } catch {
      setMsg("Something went wrong on my end. Try again in a few minutes.");
    } finally {
      setRunning(false);
    }
  }

  // Deep in the list, a new tab or filter starts again from its first job instead of leaving her halfway down.
  const toListTop = () => {
    const el = document.getElementById("jobs");
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView();
  };
  const clearAll = () => {
    setFilters(new Set());
    setByPay(false);
    setOnlyNew(false);
    setQ("");
  };
  const goTo = (t: Tab) => {
    setTab(t);
    document.getElementById("jobs")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="garden relative min-h-screen overflow-x-clip">
      {PETALS.map((p, i) => (
        <span key={i} className="petal" style={{ left: p.left, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }} aria-hidden />
      ))}

      <Hero
        action={
          <button onClick={() => goTo("saved")} className="px-btn hot h-11 px-4 text-[15px]">
            My jobs {counts.saved > 0 && `(${counts.saved})`}
          </button>
        }
        dog={<TalkingDog />}
        search={
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              (document.activeElement as HTMLElement | null)?.blur(); // closes the phone keyboard so the results show
              goTo("all");
            }}
            className="px mx-auto mt-10 flex max-w-xl items-center gap-2 p-2 pl-4"
          >
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Try “social media”"
              aria-label="Search jobs"
              enterKeyHint="search"
              className="h-11 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-[var(--label-2)]"
            />
            <button className="px-btn hot h-11 px-5 text-[16px]">Search</button>
          </form>
        }
        counter={
          <>
            {jobs.length ? `${counts.all.toLocaleString()} jobs ang naghihintay sayo` : "Balik ka maya-maya ha"}
            <span className="blink">_</span>
          </>
        }
      />

      {/* Today, on the pink ground */}
      <section className="relative bg-[var(--hot)] pb-16 pt-6">
        <p className="px-5 text-center font-display text-[19px] font-bold tracking-[0.2em] text-white">MY PICKS FOR YOU TODAY</p>
        <div className="mx-auto mt-6 max-w-3xl px-5">
          <div className="px p-5">
            <h2 className="font-display text-[22px] font-semibold">These look good for you</h2>
            {jobs.length === 0 ? (
              <p className="mt-3 text-[16px] text-[var(--label-2)]">I can’t load the jobs right now. They’ll be back here soon.</p>
            ) : best.length ? (
              <ul className="mt-2">
                {best.map((j) => (
                  <li key={j.id} className="border-b-2 border-dashed border-[var(--separator)] last:border-0">
                    <button onClick={() => setOpenJob(j)} className="group flex w-full items-center gap-3 py-3 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 text-[17px] font-bold group-hover:text-[var(--hot-deep)]">{j.title}</span>
                        <span className="text-[14px] text-[var(--label-2)]">
                          {KINDS[j.va?.kind ?? "admin"].label} · {pay(j).text}
                        </span>
                      </span>
                      <span className="font-display text-[18px] text-[var(--hot-deep)] transition-transform group-hover:translate-x-1">→</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[16px] text-[var(--label-2)]">You’ve gone through all my picks. I’ll have new ones tomorrow.</p>
            )}
            {newCount > 0 && (
              <button
                onClick={() => {
                  setOnlyNew(true);
                  goTo("all");
                }}
                className="px-btn mt-3 h-11 px-4 text-[15px]"
              >
                {newCount} new since you last checked
              </button>
            )}
          </div>

        </div>
      </section>

      {/* Jobs */}
      <main id="jobs" className="relative mx-auto max-w-5xl scroll-mt-2 px-5 pb-20 pt-10">
        {/* Only the tabs stick, so they stay reachable without eating the screen. Not sticky on sideways phones, where it would cover a third of the screen. */}
        <div className="top-0 z-20 [@media(min-height:500px)]:sticky -mx-5 bg-[var(--bg)]/95 px-5 pb-1 pt-3 backdrop-blur">
          <div data-strip className="no-scrollbar relative -mx-5 overflow-x-auto px-5 pb-2">
            <div className="px relative inline-flex min-w-[calc(100%-8px)] p-1" role="tablist">
              <span className="seg-indicator absolute inset-y-1 left-0 bg-[var(--hot-deep)]" style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} aria-hidden />
              {TABS.map((t) => (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el;
                  }}
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => {
                    setTab(t.id);
                    toListTop();
                  }}
                  className={`px-tab relative z-10 h-11 flex-1 whitespace-nowrap px-4 text-[16px] font-semibold ${tab === t.id ? "text-white" : "text-[var(--label-2)] hover:text-[var(--hot-deep)]"}`}
                >
                  {t.label} <span className="text-[13px] opacity-75">{counts[t.id]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        {tab !== "saved" && (
          <div className="no-scrollbar -mx-5 flex items-center gap-3 overflow-x-auto px-5 py-1">
            {FILTERS.map((f) => {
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
                    toListTop();
                  }}
                  className="px-chip h-11 shrink-0 px-3 text-[15px]"
                >
                  {f.label}
                </button>
              );
            })}
            <button
              aria-pressed={byPay}
              onClick={() => {
                setByPay(!byPay);
                toListTop();
              }}
              className="px-chip h-11 shrink-0 px-3 text-[15px]"
            >
              Highest pay first
            </button>
            {onlyNew && (
              <button aria-pressed onClick={() => setOnlyNew(false)} className="px-chip h-11 shrink-0 px-3 text-[15px]">
                Only new ×
              </button>
            )}
            {q && (
              <button aria-pressed onClick={() => setQ("")} className="px-chip h-11 max-w-[60vw] shrink-0 truncate px-3 text-[15px]">
                “{q}” ×
              </button>
            )}
          </div>
        )}

        {list.length === 0 ? (
          <div className="px mt-6 flex flex-col items-center p-10 text-center">
            <span className="bob block">
              <Sprite {...DOG} px={4} />
            </span>
            <p className="mt-4 text-[17px]" role="status">
              {jobs.length === 0
                ? "I can’t load the jobs right now. Try again in a few minutes."
                : tab === "saved"
                  ? "Tap Save on any job you like and it’ll wait for you here."
                  : "Nothing matches that yet."}
            </p>
            <button
              onClick={() => {
                if (jobs.length === 0) return window.location.reload();
                clearAll();
                setTab("all");
              }}
              className="px-btn hot mt-5 h-12 px-6 text-[16px]"
            >
              {jobs.length === 0 ? "Try again" : "Show me all the jobs"}
            </button>
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-1 gap-6 min-[700px]:grid-cols-2">
              {list.slice(0, shown).map((j, i) => (
                <JobCard key={j.id} j={j} index={i} status={statuses[j.id]?.s} isNew={isNew(j) && !gone(j)} gone={gone(j)} now={now} onOpen={() => setOpenJob(j)} onStatus={(s) => mark(j, s)} />
              ))}
            </div>
            {list.length > shown && (
              <div className="mt-10 flex flex-col items-center gap-2">
                <button onClick={() => setShown(shown + PAGE)} className="px-btn hot h-12 px-8 text-[17px]">
                  Show more jobs
                </button>
                <p className="text-[14px] text-[var(--label-2)]">
                  Showing {Math.min(shown, list.length)} of {list.length}
                </p>
              </div>
            )}
          </>
        )}

        <footer className="mt-16 grid gap-6 min-[700px]:grid-cols-[1fr_auto]">
          <div className="px px-butter p-6">
            <h2 className="font-display text-[20px] font-semibold">Please be careful</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-[var(--label-2)]">
              <li>If anyone asks you to pay for training, a “starter kit” or equipment, it’s a scam.</li>
              <li>Don’t send your ID or bank details until you’ve signed a contract.</li>
              <li>If they only want to talk on Telegram or WhatsApp, tell me first.</li>
              <li>Get your rate in writing before you start any work.</li>
            </ul>
          </div>
          <div className="flex flex-col items-center justify-center gap-3">
            <button onClick={lookForNewJobs} disabled={running} aria-busy={running} className="px-btn hot h-12 px-6 text-[16px]">
              {running ? "Looking…" : "Look for new jobs"}
            </button>
            {msg && <p role="status" className="max-w-[16rem] text-center text-[14px] text-[var(--label-2)]">{msg}</p>}
            <Link href="/" className="flex h-11 items-center px-3 font-display text-[15px] text-[var(--label-2)] hover:text-[var(--hot-deep)] sm:hidden">
              Back to Radar
            </Link>
          </div>
        </footer>
      </main>

      {openJob && <JobSheet key={openJob.id} j={openJob} status={statuses[openJob.id]?.s} gone={gone(openJob)} closed={closed.has(openJob.id)} now={now} onStatus={(s) => mark(openJob, s)} onClose={() => setOpenJob(null)} />}

      {undo && (
        <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
          <div className="px animate-pop-in pointer-events-auto flex items-center gap-4 p-2 pl-4 text-[16px]">
            {undo.text}
            <button onClick={() => takeBack(undo)} className="px-btn h-11 px-4 text-[15px]">
              Undo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
