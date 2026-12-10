import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { loadImported } from "@/lib/store.ts";
import SyncButton from "./sync-button";

const BOARDS = [
  { name: "Prosple", url: "https://ph.prosple.com/software-engineering-internships-philippines", note: "Scans all internship categories (software, data, IT, AI, Manila, remote) in one click." },
  { name: "JobStreet", url: "https://ph.jobstreet.com/software-developer-internship-jobs", note: "Scans the developer, AI, ML, IT, data and remote internship searches, plus virtual-assistant jobs, in one click." },
  { name: "OnlineJobs.ph", url: "https://www.onlinejobs.ph/jobseekers/jobsearch?jobkeyword=virtual+assistant", note: "For the VA Garden: scans 10 VA searches (admin, social media, support, GoHighLevel, automation…) in one click." },
];

export default function ImportPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <Link href="/" className="text-[15px] text-[var(--tint)]">‹ Radar</Link>
      <h1 className="mt-2 text-[34px] font-bold leading-tight tracking-tight">Sync job boards</h1>
      <p className="mt-2 text-[15px] text-[var(--label-2)]">
        Prosple, JobStreet and OnlineJobs.ph block our server, so the daily search can’t read them. This button runs in your own browser
        instead: one click on each site pulls in every internship listing there. They go through the same filters,
        scoring and credibility checks as everything else.
      </p>

      <Suspense fallback={null}>
        <LastSync />
      </Suspense>

      <section className="mt-6 rounded-3xl bg-[var(--surface)] p-5 shadow-sm ring-1 ring-black/5 dark:ring-white/10">
        <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[var(--label-2)]">One-time setup</h2>
        <p className="mt-2 text-[15px]">Drag this button to your bookmarks bar (show it with Ctrl+Shift+B):</p>
        <div className="mt-4">
          <SyncButton />
        </div>
      </section>

      <section className="mt-4 rounded-3xl bg-[var(--surface)] p-5 shadow-sm ring-1 ring-black/5 dark:ring-white/10">
        <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[var(--label-2)]">Each time you sync</h2>
        <ol className="mt-3 space-y-3">
          {BOARDS.map((b, i) => (
            <li key={b.name} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--fill)] text-[13px] font-semibold">{i + 1}</span>
              <div>
                <a href={b.url} target="_blank" rel="noreferrer" className="text-[17px] font-semibold text-[var(--tint)]">
                  Open {b.name} ↗
                </a>
                <span className="text-[15px]">, then click the Sync job boards bookmark.</span>
                <p className="text-[13px] text-[var(--label-2)]">{b.note}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[13px] text-[var(--label-2)]">
          It also works on a LinkedIn or Indeed results page (reads the page you have open). It only reads listings; it
          never signs in, applies or clicks anything. Imported listings stay until they close, or 45 days after you last synced them.
        </p>
      </section>
    </main>
  );
}

// Rendered per request (after connection()), so reading the clock here is intended.
function daysSince(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

async function LastSync() {
  await connection();
  const imported = await loadImported();
  const bySite: Record<string, { count: number; last: string }> = {};
  for (const j of imported) {
    const site = j.source.replace(" (browser import)", "");
    const cur = bySite[site] ?? { count: 0, last: "" };
    bySite[site] = { count: cur.count + 1, last: j.importedAt > cur.last ? j.importedAt : cur.last };
  }
  const entries = Object.entries(bySite);
  if (!entries.length) return <p className="mt-4 text-[15px] font-medium text-[var(--orange)]">Never synced yet.</p>;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {entries.map(([site, s]) => {
        const days = daysSince(s.last);
        return (
          <span key={site} className={`rounded-full px-3 py-1 text-[13px] font-medium ${days > 7 ? "bg-[var(--orange)]/15 text-[var(--orange)]" : "bg-[var(--green)]/15 text-[var(--green)]"}`}>
            {site}: {s.count} listings · synced {days === 0 ? "today" : `${days}d ago`}
          </span>
        );
      })}
    </div>
  );
}
