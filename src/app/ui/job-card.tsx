"use client";

import type { Job } from "@/lib/types.ts";
import type { StatusKind } from "@/lib/progress.ts";
import { cardChips, headline, shortLoc, toneClass } from "./format.ts";

// Compact card: score, title, company/location, up to 3 chips, one reason, and two quick actions.
// Tapping the card opens the detail sheet.
export default function JobCard({
  j,
  status,
  isNew,
  now,
  onOpen,
  onStatus,
}: {
  j: Job;
  status?: StatusKind;
  isNew: boolean;
  now: number;
  onOpen: () => void;
  onStatus: (s: StatusKind | null) => void;
}) {
  const chips = cardChips(j, now);
  const closingSoon = chips.some((c) => c.tone === "warn");
  const applied = status === "applied" || status === "interview" || status === "offer";
  return (
    <article
      className={`group relative flex min-w-0 gap-3 rounded-2xl bg-surface p-4 shadow-[0_1px_2px_rgb(0_0_0/.04),0_8px_24px_rgb(0_0_0/.05)] ring-1 ring-black/5 transition duration-200 ease-ios hover:-translate-y-0.5 dark:ring-white/10 ${
        closingSoon && !applied ? "animate-pulse-soft" : ""
      } ${applied ? "ring-good/40" : ""}`}
    >
      <ScoreRing score={j.score} lowInfo={!!j.flags?.lowInfo && !j.aiSummary} />
      <div className="min-w-0 flex-1">
        <button onClick={onOpen} className="block w-full text-left after:absolute after:inset-0 after:content-['']" aria-label={`Open details for ${j.title} at ${j.company}`}>
          <div className="flex items-start gap-2">
            <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug">{j.title}</h3>
            {isNew && <span className="mt-0.5 shrink-0 rounded-full bg-tint px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">New</span>}
          </div>
          <p className="mt-0.5 truncate text-[15px] text-label-2">
            {j.company} · {shortLoc(j.location)}
            {j.hybrid ? " · Hybrid" : j.remote ? " · Remote" : ""}
          </p>
        </button>
        {chips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <span key={c.label} className={`rounded-full px-2.5 py-1 text-[13px] font-medium ${toneClass[c.tone]}`}>
                {c.label}
              </span>
            ))}
          </div>
        )}
        <p className="mt-2 line-clamp-1 text-[13px] text-label-2">{headline(j)}</p>
        <div className="relative z-10 mt-3 flex gap-2">
          <button
            onClick={() => onStatus(status === "saved" ? null : "saved")}
            aria-pressed={status === "saved"}
            className={`h-11 whitespace-nowrap rounded-full px-3.5 text-[15px] font-semibold transition active:scale-[.97] ${status === "saved" ? "bg-tint text-white" : "bg-fill text-tint"}`}
          >
            {status === "saved" ? "★ Saved" : "☆ Save"}
          </button>
          <button
            onClick={() => onStatus(applied ? null : "applied")}
            aria-pressed={applied}
            className={`h-11 whitespace-nowrap rounded-full px-3.5 text-[15px] font-semibold transition active:scale-[.97] ${applied ? "bg-good text-white" : "bg-fill text-label"}`}
          >
            {applied ? `✓ ${status === "applied" ? "Applied" : status === "interview" ? "Interview" : "Offer"}` : "○ Applied"}
          </button>
          <a
            href={j.url}
            target="_blank"
            rel="noreferrer"
            className="ml-auto flex h-11 items-center whitespace-nowrap rounded-full px-2 text-[15px] font-semibold text-tint"
          >
            Open ↗
          </a>
        </div>
      </div>
    </article>
  );
}

// Fit score as a small Apple-Activity-style ring. "Limited info" listings get a dashed ring.
export function ScoreRing({ score, lowInfo, size = 48 }: { score: number; lowInfo?: boolean; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const color = score >= 70 ? "var(--green)" : score >= 50 ? "var(--tint)" : "var(--label-2)";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title={lowInfo ? `Fit ${score}/100 (limited info)` : `Fit ${score}/100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ring-track)" strokeWidth={5} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={lowInfo ? "4 5" : `${(score / 100) * c} ${c}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[15px] font-bold tabular-nums">{score}</span>
    </div>
  );
}
