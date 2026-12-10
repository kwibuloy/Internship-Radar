"use client";

import { useEffect, useRef } from "react";
import type { Job } from "@/lib/types.ts";
import type { StatusKind } from "@/lib/progress.ts";
import { KINDS, TYPE, pay, posted } from "./job-card.tsx";

const STEPS: { s: StatusKind; label: string }[] = [
  { s: "saved", label: "Saved" },
  { s: "applied", label: "Applied" },
  { s: "interview", label: "Interview" },
  { s: "offer", label: "Hired" },
];

// Everything about one job, in plain words: a bottom sheet on phones, a side panel on bigger screens.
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
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  const p = pay(j);
  const kind = KINDS[j.va?.kind ?? "admin"];
  const current = STEPS.findIndex((x) => x.s === status);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="garden m-0 mt-auto h-[90vh] max-h-none w-full max-w-none animate-sheet-up border-t-4 border-[var(--ink)] p-0 text-[var(--label)] backdrop:bg-[#4a1d33]/30 sm:ml-auto sm:mr-0 sm:mt-0 sm:h-full sm:w-[480px] sm:border-l-4 sm:border-t-0"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start gap-3 bg-[var(--blush)] px-6 pb-4 pt-5">
          <div className="min-w-0 flex-1">
            <span className={`px-2.5 py-0.5 font-display text-[14px] font-semibold ${kind.tag}`}>{kind.label}</span>
            <h2 className="mt-3 text-[24px] font-bold leading-tight">{j.title}</h2>
            {!j.company.startsWith("Employer on") && <p className="mt-1 text-[16px] text-[var(--label-2)]">{j.company}</p>}
          </div>
          <button onClick={() => ref.current?.close()} className="px-btn h-10 shrink-0 px-4 text-[15px]">
            Close
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-[16px] leading-relaxed">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className={`pay text-[17px] ${p.known ? "" : "muted"}`}>{p.text}</span>
            <span className="font-bold">{TYPE[j.va?.employment ?? "unknown"] || "Hours not stated"}</span>
            <span className="text-[14px] text-[var(--label-2)]">{posted(j.postedAt ?? j.firstSeen, now)}</span>
          </div>
          {j.va?.payText && p.known && <p className="-mt-2 text-[14px] text-[var(--label-2)]">The post says: “{j.va.payText}”</p>}

          <section className="px px-soft p-5">
            <h3 className="font-display text-[19px] font-semibold">Where you are with this job</h3>
            <p className="text-[14px] text-[var(--label-2)]">Tap a step so you can keep track.</p>
            <ol className="relative mt-4 grid grid-cols-4 gap-2">
              <span className="absolute left-[12.5%] right-[12.5%] top-[22px] h-1 bg-[var(--blush)]" aria-hidden />
              <span className="absolute left-[12.5%] top-[22px] h-1 bg-[var(--hot)] transition-all duration-500" style={{ width: current > 0 ? `${(current / 3) * 75}%` : 0 }} aria-hidden />
              {STEPS.map((x, i) => {
                const done = current >= i;
                return (
                  <li key={x.s} className="relative">
                    <button onClick={() => onStatus(status === x.s ? null : x.s)} aria-pressed={status === x.s} className="flex w-full flex-col items-center gap-2">
                      <span className={`px-btn flex h-9 w-9 items-center justify-center text-[15px] ${done ? "hot" : ""}`}>{i + 1}</span>
                      <span className={`font-display text-[14px] font-semibold ${done ? "text-[var(--hot)]" : "text-[var(--label-2)]"}`}>{x.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          {j.description && (
            <section>
              <h3 className="font-display text-[19px] font-semibold">About the job</h3>
              <p className="mt-2 whitespace-pre-line text-[var(--label-2)]">
                {j.description.slice(0, 900)}
                {j.description.length > 900 ? "…" : ""}
              </p>
              <p className="mt-2 text-[14px] text-[var(--label-2)]">The full post is on their site.</p>
            </section>
          )}

          {j.credibility.redFlags.length > 0 && <p className="bg-[#fde7ec] p-4 text-[15px] text-[var(--red)]">Be careful with this one: {j.credibility.redFlags.join("; ")}.</p>}

          <p className="px px-butter px-soft p-4 text-[15px]">
            <strong>Quick reminder:</strong> a real employer will never ask you to pay for anything. Don’t send your ID or bank details until
            you’ve signed a contract, and tell me if something feels off.
          </p>
        </div>

        <footer className="flex gap-3 border-t-4 border-[var(--ink)] bg-white px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <a href={j.url} target="_blank" rel="noreferrer" className="px-btn hot flex h-12 flex-1 items-center justify-center text-[17px]">
            Apply on the job site
          </a>
          <button
            onClick={() => {
              onStatus(status === "hidden" ? null : "hidden");
              ref.current?.close();
            }}
            className="px-btn h-12 px-4 text-[15px]"
          >
            {status === "hidden" ? "Show again" : "Not for me"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
