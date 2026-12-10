import type { RawJob } from "../types.ts";
import { getJson, stripHtml, INTERN_RE } from "./util.ts";

// Workable's public job search (jobs.workable.com). Many Philippine startups and remote-first
// companies post here; each job links to the company's own Workable page.
const SEARCHES: { query: string; location?: string }[] = [
  { query: "intern", location: "Philippines" },
  { query: "internship", location: "Philippines" },
  { query: "OJT", location: "Philippines" },
  { query: "AI intern" },
  { query: "machine learning intern" },
  { query: "software engineer intern" },
  { query: "developer intern" },
  { query: "data intern" },
];

export async function fetchWorkable(): Promise<RawJob[]> {
  return workableSearch(SEARCHES, (title) => INTERN_RE.test(title));
}

export async function workableSearch(searches: { query: string; location?: string }[], keep: (title: string) => boolean): Promise<RawJob[]> {
  const seen = new Map<string, RawJob>();
  for (const s of searches) {
    let token: string | undefined;
    for (let page = 0; page < 5; page++) {
      const params = new URLSearchParams({ query: s.query });
      if (s.location) params.set("location", s.location);
      if (token) params.set("pageToken", token);
      let d: any;
      try {
        d = await getJson(`https://jobs.workable.com/api/v1/jobs?${params}`);
      } catch {
        break;
      }
      for (const j of d.jobs ?? []) {
        if (seen.has(j.id) || !keep(j.title)) continue;
        const loc = j.location ?? {};
        const location = (j.locations ?? []).join("; ") || [loc.city, loc.subregion, loc.countryName].filter(Boolean).join(", ");
        seen.set(j.id, {
          id: `workable-${j.id}`,
          source: "Workable",
          sourceTrust: "board",
          title: j.title,
          company: j.company?.title ?? "",
          companyInfo: { website: j.company?.website, logo: j.company?.image },
          location: location || (j.workplace === "remote" ? "Remote" : ""),
          country: loc.countryName,
          remote: j.workplace === "remote",
          hybrid: j.workplace === "hybrid",
          url: j.url,
          postedAt: j.created,
          description: stripHtml([j.description, j.requirementsSection, j.benefitsSection].join("\n")),
          employmentType: j.employmentType,
          // Workable remote jobs usually list the country they hire in.
          locationRestrictions: j.workplace === "remote" && loc.countryName ? [loc.countryName] : [],
        });
      }
      token = d.nextPageToken;
      if (!token || (d.jobs ?? []).length < 20) break;
    }
  }
  return [...seen.values()];
}
