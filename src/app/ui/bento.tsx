"use client";

import type { Job } from "@/lib/types.ts";
import type { WatchItem } from "@/lib/watchlist.ts";
import type { Badge, StatusKind } from "@/lib/progress.ts";
import { ScoreRing } from "./job-card.tsx";
import { cardChips, daysUntil, headline, toneClass } from "./format.ts";

const tile = "rounded-3xl bg-surface p-4 sm:p-5 shadow-[0_1px_2px_rgb(0_0_0/.04),0_8px_24px_rgb(0_0_0/.06)] ring-1 ring-black/5 dark:ring-white/10";
const tileTitle = "text-[13px] font-semibold uppercase tracking-wide text-label-2";

export type BentoProps = {
  now: number;
  topPick?: Job;
  nextBest: Job[];
  onOpen: (j: Job) => void;
  weekly: number;
  goal: number;
  setGoal: (n: number) => void;
  streak: number;
  newCount: number;
  onShowNew: () => void;
  deadlines: Job[];
  pipeline: Record<StatusKind, number>;
  badges: Badge[];
  onShowMine: () => void;
  watch: WatchItem[];
  onShowWatch: () => void;
};

export default function Bento(p: BentoProps) {
  const applied = p.pipeline.applied + p.pipeline.interview + p.pipeline.offer;
  const stages: [string, number][] = [
    ["Saved", p.pipeline.saved],
    ["Applied", p.pipeline.applied],
    ["Interview", p.pipeline.interview],
    ["Offer", p.pipeline.offer],
  ];
  const level = p.pipeline.offer ? 4 : p.pipeline.interview ? 3 : applied ? 2 : p.pipeline.saved ? 1 : 0;

  return (
    <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Overview">
      {/* Hero: today's top pick */}
      <div className={`${tile} col-span-2 row-span-2 flex flex-col bg-gradient-to-br from-tint/12 via-surface to-ai/10`}>
        <h2 className={tileTitle}>Top pick for you</h2>
        {p.topPick ? (
          <button onClick={() => p.onOpen(p.topPick!)} className="mt-3 flex flex-col text-left">
            <div className="flex items-start gap-3">
              <ScoreRing score={p.topPick.score} size={64} />
              <div className="min-w-0">
                <p className="text-[22px] font-bold leading-tight">{p.topPick.title}</p>
                <p className="mt-1 text-[15px] text-label-2">{p.topPick.company} · {p.topPick.location}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {cardChips(p.topPick, p.now).map((c) => (
                <span key={c.label} className={`rounded-full px-2.5 py-1 text-[13px] font-medium ${toneClass[c.tone]}`}>{c.label}</span>
              ))}
            </div>
            <p className="mt-3 line-clamp-3 text-[15px] text-label-2">{headline(p.topPick)}</p>
            <span className="mt-3 text-[15px] font-semibold text-tint">See details ›</span>
          </button>
        ) : (
          <p className="mt-3 text-[15px] text-label-2">Nothing new to recommend. Run a search or sync the job boards.</p>
        )}
        {p.nextBest.length > 0 && (
          <div className="mt-auto border-t border-separator pt-3">
            <h3 className="text-[13px] font-semibold text-label-2">Also worth a look</h3>
            <ul className="mt-1">
              {p.nextBest.map((j) => (
                <li key={j.id}>
                  <button onClick={() => p.onOpen(j)} className="flex min-h-11 w-full items-center gap-3 text-left">
                    <span className="w-8 text-[15px] font-bold tabular-nums text-label-2">{j.score}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{j.title}</span>
                    <span className="hidden max-w-[40%] truncate text-[13px] text-label-2 sm:block">{j.company}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Weekly goal ring */}
      <div className={`${tile} flex flex-col items-center text-center`}>
        <h2 className={`${tileTitle} self-start`}>This week</h2>
        <GoalRing value={p.weekly} goal={p.goal} />
        <p className="mt-1 text-[13px] text-label-2">{p.weekly >= p.goal ? "Goal reached 🎉" : `${p.goal - p.weekly} more to hit your goal`}</p>
        <div className="mt-2 flex items-center gap-2" aria-label="Weekly goal">
          <button onClick={() => p.setGoal(Math.max(1, p.goal - 1))} className="h-9 w-9 rounded-full bg-fill text-[17px]" aria-label="Lower weekly goal">−</button>
          <span className="text-[13px] font-semibold tabular-nums">Goal {p.goal}</span>
          <button onClick={() => p.setGoal(Math.min(20, p.goal + 1))} className="h-9 w-9 rounded-full bg-fill text-[17px]" aria-label="Raise weekly goal">+</button>
        </div>
      </div>

      {/* New since last visit + streak */}
      <div className="grid grid-rows-2 gap-3 sm:gap-4">
        <button onClick={p.onShowNew} className={`${tile} text-left`}>
          <h2 className={tileTitle}>New</h2>
          <p className="mt-1 text-[28px] font-bold tabular-nums leading-none">{p.newCount}</p>
          <p className="mt-1 text-[13px] text-label-2">{p.newCount ? "since your last visit ›" : "All caught up ✓"}</p>
        </button>
        <div className={tile}>
          <h2 className={tileTitle}>Streak</h2>
          <p className={`mt-1 text-[28px] font-bold leading-none ${p.streak ? "" : "grayscale opacity-60"}`}>🔥 {p.streak}</p>
          <p className="mt-1 text-[13px] text-label-2">{p.streak === 1 ? "week" : "weeks"} in a row with an application</p>
        </div>
      </div>

      {/* Deadlines */}
      <div className={`${tile} col-span-2`}>
        <h2 className={tileTitle}>Closing soon</h2>
        {p.deadlines.length ? (
          <ul className="mt-2 divide-y divide-separator">
            {p.deadlines.map((j) => {
              const d = daysUntil(j.deadline, p.now)!;
              return (
                <li key={j.id}>
                  <button onClick={() => p.onOpen(j)} className="flex min-h-11 w-full items-center gap-3 py-2 text-left">
                    <span className={`w-14 shrink-0 rounded-full py-1 text-center text-[13px] font-bold ${d <= 7 ? "bg-warn/15 text-warn" : "bg-fill text-label-2"}`}>{d <= 0 ? "Today" : `${d}d`}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{j.title}</span>
                    <span className="hidden truncate text-[13px] text-label-2 sm:block">{j.company}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-[15px] text-label-2">No deadlines in the next 3 weeks among your matches.</p>
        )}
      </div>

      {/* Pipeline + badges */}
      <div className={`${tile} col-span-2`}>
        <div className="flex items-baseline justify-between">
          <h2 className={tileTitle}>Road to OJT</h2>
          <button onClick={p.onShowMine} className="text-[13px] font-semibold text-tint">My list ›</button>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {stages.map(([label, n], i) => (
            <div key={label} className="text-center">
              <div className={`h-2 rounded-full ${i < level ? "bg-good" : "bg-fill"}`} />
              <p className="mt-2 text-[20px] font-bold tabular-nums leading-none">{n}</p>
              <p className="text-[13px] text-label-2">{label}</p>
            </div>
          ))}
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {p.badges.map((b) => (
            <span
              key={b.id}
              title={b.earned ? b.label : b.hint}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold ${b.earned ? "bg-warn/12 text-label" : "bg-fill text-label-2 grayscale opacity-60"}`}
            >
              <span aria-hidden>{b.icon}</span>
              {b.label}
            </span>
          ))}
        </div>
      </div>

      {/* Opening soon (watchlist) */}
      <button onClick={p.onShowWatch} className={`${tile} col-span-2 text-left lg:col-span-4`}>
        <div className="flex items-baseline justify-between">
          <h2 className={tileTitle}>Opening soon</h2>
          <span className="text-[13px] font-semibold text-tint">{p.watch.length} programs ›</span>
        </div>
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
          {p.watch.map((w) => (
            <span key={w.company} className="shrink-0 rounded-2xl bg-surface-2 px-3 py-2 text-[13px]">
              <span className="font-semibold">{w.company}</span>
              <span className="block text-label-2">{w.usuallyOpens.split(";")[0]}</span>
            </span>
          ))}
        </div>
      </button>
    </section>
  );
}

export function GoalRing({ value, goal, color = "var(--green)", label = "applied" }: { value: number; goal: number; color?: string; label?: string }) {
  const size = 96;
  const r = 40;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / goal);
  return (
    <div className="relative mt-2" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={48} cy={48} r={r} fill="none" stroke="var(--ring-track)" strokeWidth={12} />
        {pct > 0 && (
          <circle cx={48} cy={48} r={r} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${pct * c} ${c}`} className="transition-[stroke-dasharray] duration-700 ease-ios" />
        )}
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-bold tabular-nums leading-none">{value}/{goal}</span>
        <span className="text-[11px] text-label-2">{label}</span>
      </span>
    </div>
  );
}
