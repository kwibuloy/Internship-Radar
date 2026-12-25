import { Suspense } from "react";
import type { Metadata } from "next";
import { loadPageData } from "../data.ts";
import { dropReposts, payRange, vaLevel, vaShift } from "@/lib/va.ts";
import Garden from "./garden";
import GardenSkeleton from "./skeleton";

export const metadata: Metadata = {
  title: "VA Garden",
  description: "Remote assistant jobs that pay, open to people in the Philippines.",
};

export default function VaPage() {
  return (
    <Suspense fallback={<GardenSkeleton />}>
      <Jobs />
    </Suspense>
  );
}

async function Jobs() {
  const { snapshot } = await loadPageData();
  if (!snapshot) return <Garden jobs={[]} generatedAt={null} />;
  // ~2k jobs go to her phone, so send only what the page shows. Risky posts are left out entirely: she shouldn't have
  // to judge those. Reposts of the same job show once. Postings are trimmed, the full one is a tap away on the job site.
  const jobs = dropReposts(snapshot.jobs.filter((j) => j.track === "va" && j.credibility.level !== "low"))
    .map(({ id, title, company, url, description, postedAt, firstSeen, score, va, credibility }) => ({
      id,
      title,
      company,
      url,
      description: description.length > 900 ? `${description.slice(0, 900)}…` : description,
      postedAt,
      firstSeen,
      score,
      va,
      payLo: payRange(va?.payText)?.lo,
      payHi: payRange(va?.payText)?.hi,
      level: vaLevel(title, description),
      shift: vaShift(`${title} ${description}`),
      trusted: credibility.level === "high",
      redFlags: credibility.redFlags,
    }));
  return <Garden jobs={jobs} generatedAt={snapshot.generatedAt} />;
}
