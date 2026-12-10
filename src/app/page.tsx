import { Suspense } from "react";
import { watchlist } from "@/lib/watchlist.ts";
import { aiEnabled } from "@/lib/aiReview.ts";
import { loadPageData } from "./data.ts";
import Radar from "./radar";

export default function Page() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-6xl px-4 py-12 text-[15px] text-label-2">Loading internships…</p>}>
      <Results />
    </Suspense>
  );
}

async function Results() {
  const { snapshot, lastSync } = await loadPageData();
  // VA jobs live on /va; don't ship them with the internship page.
  const internships = snapshot ? { ...snapshot, jobs: snapshot.jobs.filter((j) => j.track !== "va") } : null;
  return <Radar snapshot={internships} watchlist={watchlist} aiOn={aiEnabled()} needsKey={!!process.env.SEARCH_KEY} lastSync={lastSync} />;
}
