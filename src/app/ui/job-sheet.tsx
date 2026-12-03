"use client";

import { useEffect, useRef } from "react";
import type { Job } from "@/lib/types.ts";
import { PIPELINE, type StatusKind } from "@/lib/progress.ts";
import { ScoreRing } from "./job-card.tsx";
import { ago, cardChips, daysUntil, toneClass } from "./format.ts";

const STAGE_LABEL: Record<StatusKind, string> = { saved: "Saved", applied: "Applied", interview: "Interview", offer: "Offer", hidden: "Hidden" };

// Details for one job: a bottom sheet on phones, a side panel on desktop. Uses <dialog> so focus is trapped
// and Escape closes it.
export default function JobSheet({
  j,
  status,
  now,
  onStatus,
  onClose,
}: {
  j: Job;
  status?: StatusKind;
  now: number;
  onStatus: (s: StatusKind | null) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const deadline = daysUntil(j.deadline, now);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-0 mt-auto h-[92vh] max-h-none w-full max-w-none animate-sheet-up rounded-t-[28px] bg-surface p-0 text-label backdrop:bg-black/40 backdrop:backdrop-blur-sm sm:ml-auto sm:mr-0 sm:mt-0 sm:h-full sm:w-[440px] sm:rounded-none sm:rounded-l-[28px]"
    >
      <div className="flex h-full flex-col">
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-fill sm:hidden" aria-hidden />
        <header className="flex items-start gap-3 border-b border-separator px-5 pb-4 pt-4">
          <ScoreRing score={j.score} lowInfo={!!j.flags?.lowInfo && !j.aiSummary} size={56} />
          <div className="min-w-0 flex-1">
            <h2 className="text-[20px] font-bold leading-snug">{j.title}</h2>
            <p className="text-[15px] text-label-2">
              {j.company} · {j.location}
              {j.hybrid ? " · Hybrid" : j.remote ? " · Remote" : ""}
            </p>
          </div>
          <button onClick={() => ref.current?.close()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fill text-[17px]" aria-label="Close">
            ✕
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-[15px]">
          {/* Application stage, iOS segmented-control style */}
          <section>
            <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-label-2">Your progress</h3>
            <div className="grid grid-cols-4 gap-1 rounded-[12px] bg-fill p-1" role="radiogroup" aria-label="Application stage">
              {PIPELINE.map((s) => (
                <button
                  key={s}
                  role="radio"
                  aria-checked={status === s}
                  onClick={() => onStatus(status === s ? null : s)}
                  className={`h-11 rounded-[9px] text-[13px] font-semibold transition duration-300 ease-ios ${status === s ? "bg-surface shadow-sm" : "text-label-2"}`}
                >
                  {STAGE_LABEL[s]}
                </button>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap gap-1.5">
            {cardChips(j, now).map((c) => (
              <span key={c.label} className={`rounded-full px-2.5 py-1 text-[13px] font-medium ${toneClass[c.tone]}`}>{c.label}</span>
            ))}
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl bg-surface-2 p-4">
            <dt className="text-label-2">Pay</dt>
            <dd>{j.paid === true ? (j.salary ?? "Paid / allowance") : j.paid === false ? "Unpaid" : "Not stated"}</dd>
            <dt className="text-label-2">Deadline</dt>
            <dd>{deadline === null ? "Not stated" : deadline <= 0 ? "Closes today" : `${new Date(j.deadline!).toLocaleDateString()} (${deadline} days)`}</dd>
            {j.track === "summer-manila" && (
              <>
                <dt className="text-label-2">OJT</dt>
                <dd>{j.ojt?.note ?? "Unknown"}</dd>
              </>
            )}
            <dt className="text-label-2">Posted</dt>
            <dd>{j.postedAt ? ago(j.postedAt, now) : "Unknown"}</dd>
            <dt className="text-label-2">Source</dt>
            <dd>{j.source}</dd>
          </dl>

          {j.aiSummary && <p className="rounded-2xl bg-ai/10 p-4">{j.aiSummary}</p>}

          <section>
            <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-label-2">Why it’s here</h3>
            <ul className="space-y-1.5">
              {j.why.map((w) => (
                <li key={w} className="flex gap-2"><span className="text-good">●</span>{w}</li>
              ))}
            </ul>
            {j.credibility.redFlags.length > 0 && (
              <p className="mt-3 rounded-2xl bg-bad/10 p-3 text-bad">Watch out: {j.credibility.redFlags.join("; ")}</p>
            )}
          </section>

          <section>
            <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-label-2">About {j.company}</h3>
            <p className="text-label-2">
              {[j.companyInfo?.industry, j.companyInfo?.hq && `HQ ${j.companyInfo.hq}`, j.companyInfo?.size].filter(Boolean).join(" · ")}
            </p>
            {j.companyInfo?.description && <p className="mt-1">{j.companyInfo.description}</p>}
            {j.credibility.reasons.length > 0 && <p className="mt-2 text-[13px] text-label-2">Credibility: {j.credibility.reasons.join(" · ")}</p>}
            {j.companyInfo?.website && (
              <a href={j.companyInfo.website} target="_blank" rel="noreferrer" className="mt-1 inline-block text-tint">
                {j.companyInfo.website.replace(/^https?:\/\//, "")} ↗
              </a>
            )}
          </section>

          <details className="rounded-2xl bg-surface-2 p-4">
            <summary className="cursor-pointer font-semibold">Full posting</summary>
            <p className="mt-2 whitespace-pre-line text-label-2">{j.description.slice(0, 4000)}</p>
          </details>
        </div>

        <footer className="flex gap-2 border-t border-separator px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <a href={j.url} target="_blank" rel="noreferrer" className="flex h-12 flex-1 items-center justify-center rounded-full bg-tint text-[17px] font-semibold text-white active:scale-[.97]">
            Open posting ↗
          </a>
          <button
            onClick={() => {
              onStatus(status === "hidden" ? null : "hidden");
              ref.current?.close();
            }}
            className="h-12 rounded-full bg-fill px-5 text-[15px] font-semibold"
          >
            {status === "hidden" ? "Unhide" : "Hide"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
