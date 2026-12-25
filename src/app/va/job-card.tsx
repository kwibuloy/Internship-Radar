"use client";

import { useState } from "react";
import type { Job, VaKind } from "@/lib/types.ts";
import type { StatusKind } from "@/lib/progress.ts";

// Only what this page shows; page.tsx sends nothing else to the phone.
export type VaJob = Pick<Job, "id" | "title" | "company" | "url" | "description" | "postedAt" | "firstSeen" | "score" | "va"> & {
  trusted: boolean;
  redFlags: string[];
  payLo?: number; // both ends of the pay range the post gives, in US$/hour
  payHi?: number;
  level?: "beginner" | "senior" | "any"; // missing on copies saved before this existed
  shift?: "day" | "night" | "flexible";
};

export const SHIFT = { day: "PH daytime", night: "Night shift (US hours)", flexible: "Flexible hours" } as const;

// Each kind of job has its own color, so she can tell them apart at a glance.
export const KINDS: Record<VaKind, { label: string; tag: string }> = {
  tech: { label: "Tech", tag: "bg-[#e9dcff] text-[#6a3ca3]" },
  admin: { label: "Office & support", tag: "bg-[#ffd9e7] text-[#b02d61]" },
  marketing: { label: "Marketing", tag: "bg-[#ffecc2] text-[#8f5214]" },
};

export const TYPE: Record<string, string> = { "full-time": "Full-time", "part-time": "Part-time", project: "Per project", unknown: "" };

const PESOS = 58; // same rate as src/lib/va.ts
const usd = (n: number) => (n < 10 ? n.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1") : String(Math.round(n)));
const pesoMonth = (n: number) => `₱${Math.round((n * 160 * PESOS) / 1000)}k`;

// Pay the way the post gives it (a range stays a range), plus what that is a month in pesos, since that's how
// she thinks about salary. Monthly assumes full-time hours.
export function pay(j: VaJob) {
  const mid = j.va?.payUsdHour;
  if (mid === undefined) return { text: "Pay not stated", known: false, month: "" };
  const lo = j.payLo ?? mid;
  const hi = j.payHi ?? mid;
  if (hi > lo * 3) return { text: `$${usd(lo)}+ an hour`, known: true, month: `about ${pesoMonth(lo)}+ a month full-time` };
  if (hi > lo * 1.05)
    return { text: `$${usd(lo)}–${usd(hi)} an hour`, known: true, month: `about ${pesoMonth(lo)}–${pesoMonth(hi).slice(1)} a month full-time` };
  return { text: `$${usd(mid)} an hour`, known: true, month: `about ${pesoMonth(mid)} a month full-time` };
}

// Which site a job lives on, by its address, so she knows where Apply takes her.
const SITES: [RegExp, string][] = [
  [/onlinejobs\.ph/, "OnlineJobs.ph"],
  [/himalayas\.app/, "Himalayas"],
  [/jobstreet/, "JobStreet"],
  [/kalibrr/, "Kalibrr"],
  [/weworkremotely/, "We Work Remotely"],
  [/remotive/, "Remotive"],
  [/workable/, "Workable"],
  [/prosple/, "Prosple"],
];
export function site(url: string) {
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
  return SITES.find(([re]) => re.test(host))?.[1] ?? host;
}

export function posted(iso: string | undefined, now: number) {
  if (!iso) return "";
  const d = Math.round((now - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? "Posted today" : d === 1 ? "Posted yesterday" : `Posted ${d} days ago`;
}

export default function JobCard({
  j,
  status,
  isNew,
  gone,
  now,
  index,
  onOpen,
  onStatus,
}: {
  j: VaJob;
  status?: StatusKind;
  isNew: boolean;
  gone: boolean; // no longer in the search results
  now: number;
  index: number;
  onOpen: () => void;
  onStatus: (s: StatusKind | null) => void;
}) {
  const kind = KINDS[j.va?.kind ?? "admin"];
  const p = pay(j);
  const saved = status === "saved";
  const applied = status === "applied" || status === "interview" || status === "offer";
  const [burst, setBurst] = useState(0);
  const type = TYPE[j.va?.employment ?? "unknown"];
  // Where it was posted: the company when the board names one, otherwise the site.
  const from = j.company.startsWith("Employer on") ? site(j.url) : `${j.company}${site(j.url) ? ` on ${site(j.url)}` : ""}`;
  // Older than two weeks: still listed, but more likely already filled.
  const postedAt = j.postedAt ?? j.firstSeen;
  const old = !!postedAt && now - new Date(postedAt).getTime() > 14 * 86400000;

  return (
    <article className="px lift rise flex cursor-pointer flex-col p-4 sm:p-5" style={{ animationDelay: `${(index % 12) * 50}ms` }} onClick={onOpen}>
      {(isNew || gone || j.trusted) && (
        <div className="mb-2 flex flex-wrap items-center gap-2 font-display text-[14px] font-semibold">
          {isNew && <span className="bg-[#d8f0df] px-2.5 py-0.5 text-[#2f7048]">New</span>}
          {gone && <span className="bg-[#eee6ea] px-2.5 py-0.5 text-[#6a4a59]">Might be closed</span>}
          {j.trusted && <span className="bg-[#eef6f0] px-2.5 py-0.5 text-[#2f7048]">Trusted company</span>}
        </div>
      )}
      <h3 className="text-[19px] font-bold leading-snug">
        {/* A real button so keyboards and screen readers can open the job; the click bubbles up to the card. */}
        <button className="w-full text-left">
          <span className="line-clamp-2 [overflow-wrap:anywhere]">{j.title}</span>
        </button>
      </h3>
      {/* Pay first: it's what decides whether she opens the job. */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className={`pay text-[16px] ${p.known ? "" : "muted"}`}>{p.text}</span>
        {type && <span className="text-[15px] font-bold">{type}</span>}
        {p.month && <span className="w-full text-[14px] text-[var(--label-2)]">{p.month}</span>}
      </div>
      <p className="mt-2 text-[14px] text-[var(--label-2)]">
        <span className={old ? "font-semibold text-[var(--orange)]" : ""}>{posted(j.postedAt ?? j.firstSeen, now)}</span>
        {[j.shift && SHIFT[j.shift], from, kind.label].filter(Boolean).map((t) => ` · ${t}`)}
      </p>

      <div className="mt-auto flex gap-4 pt-4" onClick={(e) => e.stopPropagation()}>
        {/* Once she applied, the job stays on her list anyway, so Save steps aside instead of looking un-saved. */}
        {!applied && (
          <button
            onClick={() => {
              if (!saved) setBurst(burst + 1);
              onStatus(saved ? null : "saved");
            }}
            aria-pressed={saved}
            className={`px-btn burst ${burst ? "go" : ""} ${saved ? "hot" : ""} h-11 flex-1 text-[16px]`}
          >
            <span key={burst} className={`inline-block ${burst ? "pop" : ""}`}>{saved ? "Saved" : "Save"}</span>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <span key={`${burst}-${a}`} className="dot" style={{ ["--a" as string]: `${a}deg` }} />
            ))}
          </button>
        )}
        <button onClick={() => onStatus(applied ? null : "applied")} aria-pressed={applied} className={`px-btn ${applied ? "mint" : ""} h-11 flex-1 text-[16px]`}>
          {applied ? "Applied" : "I applied"}
        </button>
      </div>
    </article>
  );
}
