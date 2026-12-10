import { Suspense } from "react";
import type { Metadata } from "next";
import { loadPageData } from "../data.ts";
import Garden from "./garden";

export const metadata: Metadata = {
  title: "VA Garden",
  description: "Remote assistant jobs that pay, open to people in the Philippines.",
};

export default function VaPage() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-5xl px-5 py-12 text-[17px]">Loading jobs…</p>}>
      <Jobs />
    </Suspense>
  );
}

async function Jobs() {
  const { snapshot } = await loadPageData();
  // Only VA jobs are shipped to this page, with postings trimmed: there are ~2k of them, and the full post is one
  // tap away on the job site.
  const va = snapshot
    ? {
        ...snapshot,
        jobs: snapshot.jobs
          .filter((j) => j.track === "va")
          .map((j) => ({ ...j, description: j.description.slice(0, 900), companyInfo: undefined })),
      }
    : null;
  return <Garden snapshot={va} />;
}
