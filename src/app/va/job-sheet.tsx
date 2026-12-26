"use client";

import { useEffect, useRef } from "react";
import type { StatusKind } from "@/lib/progress.ts";
import { KINDS, SHIFT, TYPE, pay, posted, site, type VaJob } from "./job-card.tsx";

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
  gone,
  closed,
  now,
  onStatus,
  onClose,
  onPrev,
  onNext,
}: {
  j: VaJob;
  status?: StatusKind;
  gone: boolean;
  closed: boolean;
  now: number;
  onStatus: (s: StatusKind | null) => void;
  onClose: () => void;
  onPrev?: () => void; // the jobs before and after this one in her list, so she can go through them without closing
  onNext?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Listen for the dialog's own close event (Close button, backdrop, Escape, Android back). React's onClose prop
  // sometimes missed it, which left the job "open" so tapping the same card again did nothing.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal();
    const done = () => closeRef.current();
    d.addEventListener("close", done);
    return () => d.removeEventListener("close", done);
  }, []);
  // A different job in the same sheet starts at its top.
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [j.id]);
  const p = pay(j);
  const kind = KINDS[j.va?.kind ?? "admin"];
  const current = STEPS.findIndex((x) => x.s === status);

  return (
    <dialog
      ref={ref}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLInputElement) return;
        if (e.key === "ArrowLeft" && onPrev) onPrev();
        if (e.key === "ArrowRight" && onNext) onNext();
      }}
      aria-label={j.title}
      className="garden m-0 mt-auto h-[90dvh] max-h-none w-full max-w-none animate-sheet-up border-t-4 border-[var(--ink)] p-0 text-[var(--label)] backdrop:bg-[#4a1d33]/30 sm:ml-auto sm:mr-0 sm:mt-0 sm:h-dvh sm:w-[480px] sm:border-l-4 sm:border-t-0"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start gap-3 bg-[var(--blush)] px-5 pb-4 pt-5 sm:px-6 [@media(max-height:500px)]:py-2">
          <div className="min-w-0 flex-1">
            <span className={`px-2.5 py-0.5 font-display text-[14px] font-semibold ${kind.tag}`}>{kind.label}</span>
            <h2 className="mt-3 line-clamp-4 text-[22px] font-bold leading-tight [overflow-wrap:anywhere] sm:text-[24px] [@media(max-height:500px)]:mt-1 [@media(max-height:500px)]:line-clamp-1">{j.title}</h2>
            {!j.company.startsWith("Employer on") && <p className="mt-1 text-[16px] text-[var(--label-2)]">{j.company}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            {(onPrev || onNext) && (
              <>
                <button onClick={onPrev} disabled={!onPrev} aria-label="Previous job" className="px-btn h-11 w-11 text-[18px] disabled:opacity-40">
                  ‹
                </button>
                <button onClick={onNext} disabled={!onNext} aria-label="Next job" className="px-btn h-11 w-11 text-[18px] disabled:opacity-40">
                  ›
                </button>
              </>
            )}
            <button onClick={() => ref.current?.close()} className="px-btn h-11 px-4 text-[15px]">
              Close
            </button>
          </div>
        </header>

        <div ref={body} className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 text-[16px] leading-relaxed">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className={`pay text-[17px] ${p.known ? "" : "muted"}`}>{p.text}</span>
            <span className="font-bold">{TYPE[j.va?.employment ?? "unknown"] || "Hours not stated"}</span>
            {j.shift && <span className="font-bold">{SHIFT[j.shift]}</span>}
            {j.level === "beginner" && <span className="bg-[#d8f0df] px-2 font-display text-[14px] font-semibold text-[#2f7048]">Pwede sa beginner</span>}
            <span className="text-[14px] text-[var(--label-2)]">{posted(j.postedAt ?? j.firstSeen, now)}</span>
          </div>
          {p.known && (
            <p className="-mt-2 text-[14px] text-[var(--label-2)]">
              {p.month}
              {j.va?.payText && <>. The post says: “{j.va.payText}”</>}
            </p>
          )}

          {gone && (
            <p className="bg-[#f3ebef] p-4 text-[15px]">
              {closed
                ? "Ay, I just checked and they closed this one already. I took it off the list so it won’t waste your time."
                : "This one isn’t in my list anymore, so they might have closed it. I kept it here for you so you can still track it."}
            </p>
          )}

          {j.redFlags.length > 0 ? (
            <p className="bg-[#fde7ec] p-4 text-[15px] text-[var(--red)]">
              <strong>Be careful with this one:</strong> {j.redFlags.join("; ")}. A real employer will never ask you to pay for anything.
            </p>
          ) : (
            <p className="px px-butter px-soft p-4 text-[15px]">
              <strong>Quick reminder:</strong> a real employer will never ask you to pay for anything. Don’t send your ID or bank details until
              you’ve signed a contract.
            </p>
          )}

          {j.description ? (
            <section>
              <h3 className="font-display text-[19px] font-semibold">About the job</h3>
              <p className="mt-2 whitespace-pre-line [overflow-wrap:anywhere] text-[var(--label-2)]">
                {j.description}
              </p>
              <p className="mt-2 text-[14px] text-[var(--label-2)]">The full post is on their site.</p>
            </section>
          ) : (
            <p className="text-[var(--label-2)]">They didn’t write much here. Tap Apply to see the full post on their site.</p>
          )}

          <section className="px px-soft p-4 sm:p-5">
            <h3 className="font-display text-[19px] font-semibold">Where you are with this job</h3>
            <p className="text-[14px] text-[var(--label-2)]">Tap a step so you can keep track.</p>
            <ol className="relative mt-4 grid grid-cols-4 gap-1 sm:gap-2">
              <span className="absolute left-[12.5%] right-[12.5%] top-[22px] h-1 bg-[var(--blush)]" aria-hidden />
              <span className="absolute left-[12.5%] top-[22px] h-1 bg-[var(--hot)] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: current > 0 ? `${(current / 3) * 75}%` : 0 }} aria-hidden />
              {STEPS.map((x, i) => {
                const done = current >= i;
                return (
                  <li key={x.s} className="relative">
                    <button onClick={() => onStatus(status === x.s ? null : x.s)} aria-pressed={status === x.s} className="flex w-full flex-col items-center gap-2">
                      <span className={`px-btn flex h-9 w-9 items-center justify-center text-[15px] ${done ? "hot" : ""}`}>{i + 1}</span>
                      <span className={`font-display text-[13px] font-semibold sm:text-[14px] ${done ? "text-[var(--hot-deep)]" : "text-[var(--label-2)]"}`}>{x.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <footer className="flex gap-4 border-t-4 border-[var(--ink)] bg-white px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 [@media(max-height:500px)]:py-2">
          <a href={j.url} target="_blank" rel="noreferrer" className="px-btn hot flex h-12 flex-1 items-center justify-center px-2 text-center text-[16px] leading-tight sm:text-[17px]">
            {gone ? "Check the post" : site(j.url) ? `Apply on ${site(j.url)}` : "Apply on the job site"}
          </a>
          <button
            onClick={() => {
              onStatus(status === "hidden" ? null : "hidden");
              ref.current?.close();
            }}
            className="px-btn h-12 shrink-0 px-3 text-[15px]"
          >
            {status === "hidden" ? "Show again" : "Not for me"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
