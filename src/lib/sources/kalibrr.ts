import type { RawJob } from "../types.ts";
import { getJson, stripHtml } from "./util.ts";

// Kalibrr is a Philippine job board with a public JSON search used by its own website.
const QUERIES = [
  "intern", "internship", "OJT", "AI intern", "machine learning intern", "data intern", "software intern",
  "developer intern", "IT intern", "web developer intern", "data science intern", "engineering intern",
];

export async function fetchKalibrr(): Promise<RawJob[]> {
  return kalibrrSearch(QUERIES, 300);
}

export async function kalibrrSearch(queries: string[], maxResults: number): Promise<RawJob[]> {
  const seen = new Map<string, RawJob>();
  for (const q of queries) {
    for (let offset = 0; offset < maxResults; offset += 100) {
      const url = `https://www.kalibrr.com/kjs/job_board/search?limit=100&offset=${offset}&text=${encodeURIComponent(q)}`;
      let data: any;
      try {
        data = await getJson(url);
      } catch {
        break;
      }
      const jobs: any[] = data?.jobs ?? [];
      for (const j of jobs) {
        const id = `kalibrr-${j.id}`;
        if (seen.has(id)) continue;
        const loc = j.google_location?.address_components ?? {};
        const c = j.company_info ?? j.company ?? {};
        const salary =
          j.base_salary || j.maximum_salary
            ? `${j.salary_currency ?? "PHP"} ${j.base_salary ?? "?"}–${j.maximum_salary ?? "?"}${j.salary_interval ? " / " + j.salary_interval : ""}`
            : undefined;
        seen.set(id, {
          id,
          source: "Kalibrr",
          sourceTrust: j.company?.verified_business ? "verified-board" : "board",
          title: (j.name ?? "").trim(),
          company: (j.company_name ?? c.name ?? "").trim(),
          companyInfo: {
            description: stripHtml(c.description, 900),
            industry: c.industry,
            verified: !!j.company?.verified_business,
            logo: j.company?.logo_small,
          },
          location: [loc.city, loc.region, loc.country].filter(Boolean).join(", "),
          country: loc.country,
          remote: !!j.is_work_from_home,
          hybrid: !!j.is_hybrid,
          url: `https://www.kalibrr.com/c/${c.code ?? j.company?.code}/jobs/${j.id}/${j.slug}`,
          postedAt: j.activation_date,
          deadline: j.application_end_date,
          salary,
          description: [stripHtml(j.description), stripHtml(j.qualifications)].join("\n") + (j.function ? `\nFunction: ${j.function}` : ""),
          employmentType: j.tenure,
        });
      }
      if (jobs.length < 100) break;
    }
  }
  return [...seen.values()];
}
