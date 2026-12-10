"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Job, Snapshot, VaKind } from "@/lib/types.ts";
import { useStored, writeStored } from "@/lib/useStored.ts";
import { useNow } from "@/lib/useNow.ts";
import { parseStatuses, setStatus, type StatusKind } from "@/lib/progress.ts";
import { DOG, CLOUD, HEART, PixelEdge, SPARKLE, Sprite, Tree } from "./pixel.tsx";
import JobCard, { KINDS, pay } from "./job-card.tsx";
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
const SPARKLES = [
  { top: "18%", left: "12%", d: 0 },
  { top: "30%", left: "86%", d: 0.5 },
  { top: "58%", left: "22%", d: 1 },
  { top: "12%", left: "70%", d: 0.3 },
  { top: "52%", left: "80%", d: 0.8 },
];

export default function Garden({ snapshot }: { snapshot: Snapshot | null }) {
  const now = useNow(snapshot ? new Date(snapshot.generatedAt).getTime() : 0);
  const [tab, setTab] = useState<Tab>("all");
  const [filters, setFilters] = useState<Set<Filter>>(new Set());
  const [byPay, setByPay] = useState(false);
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [openJob, setOpenJob] = useState<Job | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [onlyNew, setOnlyNew] = useState(false);

  // Her own list, separate from the internship tracker.
  const [statusJson, setStatusJson] = useStored("va-status", "{}");
  const statuses = useMemo(() => parseStatuses(statusJson), [statusJson]);
  const [prevVisit] = useStored("va-prev-visit", "");
  useEffect(() => {
    if (!snapshot || sessionStorage.getItem("va-visit-rolled")) return;
    sessionStorage.setItem("va-visit-rolled", "1");
    writeStored("va-prev-visit", localStorage.getItem("va-last-visit"));
    writeStored("va-last-visit", new Date().toISOString());
  }, [snapshot]);

  // Risky posts are never shown here; she shouldn't have to judge that.
  const jobs = useMemo(() => (snapshot?.jobs ?? []).filter((j) => j.track === "va" && j.credibility.level !== "low"), [snapshot]);
  const isNew = (j: Job) => !!prevVisit && !!j.firstSeen && j.firstSeen > prevVisit;

  // Back to the first page whenever what she's looking at changes.
  const viewKey = `${tab}|${[...filters].join()}|${byPay}|${q}|${onlyNew}`;
  const [lastKey, setLastKey] = useState(viewKey);
  if (lastKey !== viewKey) {
    setLastKey(viewKey);
    setShown(PAGE);
  }

  function mark(id: string, s: StatusKind | null) {
    setStatusJson(JSON.stringify(setStatus(statuses, id, s, new Date())));
  }

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { all: 0, tech: 0, admin: 0, marketing: 0, saved: 0 };
    for (const j of jobs) {
      const st = statuses[j.id]?.s;
      if (st === "hidden") continue;
      c.all++;
      c[j.va?.kind ?? "admin"]++;
      if (st) c.saved++;
    }
    return c;
  }, [jobs, statuses]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const l = jobs.filter((j) => {
      const st = statuses[j.id]?.s;
      if (tab === "saved") return !!st && st !== "hidden";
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
  }, [jobs, statuses, tab, filters, byPay, q, onlyNew, prevVisit]);

  const best = useMemo(() => jobs.filter((j) => !statuses[j.id]).sort((a, b) => b.score - a.score).slice(0, 3), [jobs, statuses]);
  const newCount = useMemo(() => jobs.filter((j) => isNew(j) && !statuses[j.id]).length, [jobs, statuses, prevVisit]); // eslint-disable-line react-hooks/exhaustive-deps

  // Highlight that slides behind the active tab.
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState({ x: 0, w: 0 });
  useEffect(() => {
    const el = tabRefs.current[tab];
    if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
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

  const goTo = (t: Tab) => {
    setTab(t);
    document.getElementById("jobs")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="garden relative min-h-screen overflow-x-hidden">
      {PETALS.map((p, i) => (
        <span key={i} className="petal" style={{ left: p.left, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }} aria-hidden />
      ))}

      {/* Hero: a little pixel garden */}
      <section className="sky relative overflow-hidden">
        <span className="drift absolute top-[14%]" style={{ animationDuration: "70s", animationDelay: "-20s" }} aria-hidden>
          <Sprite {...CLOUD} px={6} />
        </span>
        <span className="drift absolute top-[34%]" style={{ animationDuration: "95s", animationDelay: "-60s" }} aria-hidden>
          <Sprite {...CLOUD} px={4} />
        </span>
        <span className="drift absolute top-[6%]" style={{ animationDuration: "120s", animationDelay: "-5s" }} aria-hidden>
          <Sprite {...CLOUD} px={3} />
        </span>
        {SPARKLES.map((s, i) => (
          <span key={i} className="twinkle absolute" style={{ top: s.top, left: s.left, animationDelay: `${s.d}s` }} aria-hidden>
            <Sprite {...SPARKLE} px={3} />
          </span>
        ))}

        <nav className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-5 pt-5">
          <span className="flex items-center gap-2 font-display text-[22px] font-bold text-[var(--hot)]">
            <Sprite {...HEART} px={3} /> VA Garden
          </span>
          <div className="flex items-center gap-3">
            <Link href="/" className="hidden font-display text-[15px] text-[var(--label-2)] hover:text-[var(--hot)] sm:block">
              Back to Radar
            </Link>
            <button onClick={() => goTo("saved")} className="px-btn hot h-10 px-4 text-[15px]">
              My jobs {counts.saved > 0 && `(${counts.saved})`}
            </button>
          </div>
        </nav>

        <div className="relative z-10 mx-auto max-w-3xl px-5 pb-40 pt-10 text-center sm:pb-48 sm:pt-14">
          <h1 className="font-display text-[44px] font-bold leading-[1.02] text-[var(--ink)] sm:text-[68px]">
            I found you
            <br />
            <span className="text-[var(--hot)]">some jobs.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[17px] text-[var(--label-2)]">I made this so you don’t have to dig through job sites. Everything here is remote, pays, and is open to people in the Philippines. I look for new ones every day.</p>

          <div className="relative mx-auto mt-6 w-fit">
            <span className="hop block" aria-hidden>
              <Sprite {...DOG} px={6} />
            </span>
            <span className="px px-soft absolute -right-16 -top-6 flex items-center px-2 py-1.5" aria-hidden>
              <span className="bob block">
                <Sprite {...HEART} px={2} />
              </span>
            </span>
            <span className="float-up absolute -left-6 top-4" aria-hidden>
              <Sprite {...HEART} px={2} />
            </span>
            <span className="float-up absolute -right-4 top-10" style={{ animationDelay: "1.6s" }} aria-hidden>
              <Sprite {...HEART} px={2} />
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              goTo("all");
            }}
            className="px mx-auto mt-6 flex max-w-xl items-center gap-2 p-2 pl-4"
          >
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="What are you looking for? Like “social media”"
              aria-label="Search jobs"
              className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-[var(--label-2)]"
            />
            <button className="px-btn hot h-10 px-5 text-[16px]">Search</button>
          </form>
          <p className="mt-3 font-display text-[15px] text-[var(--label-2)]">
            {counts.all.toLocaleString()} jobs waiting for you
            <span className="blink">_</span>
          </p>
        </div>

        <span className="sway absolute bottom-6 left-[-30px] sm:left-[2%]" aria-hidden>
          <Tree seed={1} px={7} />
        </span>
        <span className="sway absolute bottom-6 left-[18%] hidden md:block" style={{ animationDelay: "0.7s" }} aria-hidden>
          <Tree seed={2} px={4} />
        </span>
        <span className="sway absolute bottom-6 right-[-20px] sm:right-[3%]" style={{ animationDelay: "1.2s" }} aria-hidden>
          <Tree seed={3} px={6} />
        </span>
        <span className="sway absolute bottom-6 right-[20%] hidden md:block" style={{ animationDelay: "0.3s" }} aria-hidden>
          <Tree seed={0} px={3} />
        </span>
        <PixelEdge color="var(--hot)" className="absolute inset-x-0 bottom-0 h-10 w-full" />
      </section>

      {/* Today, on the pink ground */}
      <section className="relative bg-[var(--hot)] pb-16 pt-6">
        <p className="text-center font-display text-[15px] font-semibold tracking-[0.2em] text-white/90">MY PICKS FOR YOU TODAY</p>
        <div className="mx-auto mt-6 max-w-3xl px-5">
          <div className="px p-5">
            <h2 className="font-display text-[22px] font-semibold">These look good for you</h2>
            {best.length ? (
              <ul className="mt-2">
                {best.map((j) => (
                  <li key={j.id} className="border-b-2 border-dashed border-[var(--separator)] last:border-0">
                    <button onClick={() => setOpenJob(j)} className="group flex w-full items-center gap-3 py-3 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 text-[17px] font-bold group-hover:text-[var(--hot)]">{j.title}</span>
                        <span className="text-[14px] text-[var(--label-2)]">
                          {KINDS[j.va?.kind ?? "admin"].label} · {pay(j).text}
                        </span>
                      </span>
                      <span className="font-display text-[18px] text-[var(--hot)] transition-transform group-hover:translate-x-1">→</span>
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
                className="px-btn mt-3 h-10 px-4 text-[15px]"
              >
                {newCount} new since you last checked
              </button>
            )}
          </div>

        </div>
      </section>

      {/* Jobs */}
      <main id="jobs" className="relative mx-auto max-w-5xl scroll-mt-2 px-5 pb-20 pt-10">
        <div className="sticky top-0 z-20 -mx-5 bg-[var(--bg)]/95 px-5 pb-2 pt-3 backdrop-blur">
          <div className="no-scrollbar overflow-x-auto pb-2">
            <div className="px relative inline-flex min-w-[calc(100%-8px)] p-1" role="tablist">
              <span className="seg-indicator absolute inset-y-1 left-0 bg-[var(--hot)]" style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} aria-hidden />
              {TABS.map((t) => (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el;
                  }}
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-tab relative z-10 h-10 flex-1 whitespace-nowrap px-4 text-[16px] font-semibold ${tab === t.id ? "text-white" : "text-[var(--label-2)] hover:text-[var(--hot)]"}`}
                >
                  {t.label} <span className="text-[13px] opacity-75">{counts[t.id]}</span>
                </button>
              ))}
            </div>
          </div>
          {tab !== "saved" && (
            <div className="no-scrollbar flex items-center gap-3 overflow-x-auto py-1">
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
                    }}
                    className="px-chip h-9 shrink-0 px-3 text-[15px]"
                  >
                    {f.label}
                  </button>
                );
              })}
              <button aria-pressed={byPay} onClick={() => setByPay(!byPay)} className="px-chip h-9 shrink-0 px-3 text-[15px]">
                Highest pay first
              </button>
              {onlyNew && (
                <button aria-pressed onClick={() => setOnlyNew(false)} className="px-chip h-9 shrink-0 px-3 text-[15px]">
                  Only new ×
                </button>
              )}
              {q && (
                <button aria-pressed onClick={() => setQ("")} className="px-chip h-9 shrink-0 px-3 text-[15px]">
                  “{q}” ×
                </button>
              )}
            </div>
          )}
        </div>

        {list.length === 0 ? (
          <div className="px mt-6 flex flex-col items-center p-10 text-center">
            <span className="bob block">
              <Sprite {...DOG} px={4} />
            </span>
            <p className="mt-4 text-[17px]">{tab === "saved" ? "Tap Save on any job you like and it’ll wait for you here." : "Nothing matches that yet. Try another tab or turn off a filter."}</p>
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
              {list.slice(0, shown).map((j, i) => (
                <JobCard key={j.id} j={j} index={i} status={statuses[j.id]?.s} isNew={isNew(j)} now={now} onOpen={() => setOpenJob(j)} onStatus={(s) => mark(j.id, s)} />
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

        <footer className="mt-16 grid gap-6 sm:grid-cols-[1fr_auto]">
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
            <button onClick={lookForNewJobs} disabled={running} className="px-btn hot h-12 px-6 text-[16px]">
              {running ? "Looking…" : "Look for new jobs"}
            </button>
            {msg && <p className="max-w-[16rem] text-center text-[14px] text-[var(--label-2)]">{msg}</p>}
            <Link href="/" className="font-display text-[15px] text-[var(--label-2)] hover:text-[var(--hot)] sm:hidden">
              Back to Radar
            </Link>
          </div>
        </footer>
      </main>

      {openJob && <JobSheet key={openJob.id} j={openJob} status={statuses[openJob.id]?.s} now={now} onStatus={(s) => mark(openJob.id, s)} onClose={() => setOpenJob(null)} />}

    </div>
  );
}
