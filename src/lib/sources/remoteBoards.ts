import type { RawJob } from "../types.ts";
import { getJson, stripHtml, INTERN_RE } from "./util.ts";

// Free remote-job APIs. Each asks to be credited and linked back, which the site does on every card.

export async function fetchHimalayas(): Promise<RawJob[]> {
  // Searches restricted to jobs open to the Philippines come first, then worldwide ones.
  const searches = [
    ...["intern", "internship", "trainee", "developer", "AI", "data"].map((q) => `q=${encodeURIComponent(q)}&country=Philippines`),
    ...["intern", "internship", "AI intern", "machine learning intern", "software engineer intern", "student"].map((q) => `q=${encodeURIComponent(q)}`),
  ];
  return himalayasSearch(searches, (j) => j.employmentType === "Intern" || INTERN_RE.test(j.title), 3);
}

// Shared Himalayas search: runs each query (paged) and keeps the jobs `keep` accepts.
export async function himalayasSearch(searches: string[], keep: (j: { title: string; employmentType?: string }) => boolean, maxPages: number): Promise<RawJob[]> {
  const out: RawJob[] = [];
  const seen = new Set<string>();
  for (const query of searches) {
    for (let page = 1; page <= maxPages; page++) {
      let d: any;
      try {
        d = await getJson(`https://himalayas.app/jobs/api/search?${query}&page=${page}`);
      } catch {
        break;
      }
      const jobs: any[] = d?.jobs ?? [];
      for (const j of jobs) {
        if (seen.has(j.guid)) continue;
        seen.add(j.guid);
        if (!keep(j)) continue;
        const min = j.minSalary && j.minSalary !== "None" ? j.minSalary : null;
        const max = j.maxSalary && j.maxSalary !== "None" ? j.maxSalary : null;
        out.push({
          id: `himalayas-${j.guid}`,
          source: "Himalayas",
          sourceTrust: "board",
          title: j.title,
          company: j.companyName,
          companyInfo: { description: j.excerpt, logo: j.companyLogo },
          location: (j.locationRestrictions ?? []).join(", ") || "Remote (worldwide)",
          remote: true,
          url: j.applicationLink || j.guid,
          postedAt: j.pubDate ? new Date(Number(j.pubDate) * 1000).toISOString() : undefined,
          deadline: j.expiryDate ? new Date(Number(j.expiryDate) * 1000).toISOString() : undefined,
          salary: min || max ? `${j.currency ?? "USD"} ${min ?? "?"}–${max ?? "?"} / ${j.salaryPeriod ?? "year"}` : undefined,
          description: stripHtml(j.description),
          employmentType: j.employmentType,
          locationRestrictions: j.locationRestrictions ?? [],
          tags: [...(j.categories ?? []), ...(j.parentCategories ?? [])],
        });
      }
      if (jobs.length < 20) break;
    }
  }
  return out;
}

export async function fetchRemotive(): Promise<RawJob[]> {
  return remotiveSearch(["intern", "internship", "junior", "student"], (j) => INTERN_RE.test(j.title) || j.job_type === "internship");
}

export async function remotiveSearch(queries: string[], keep: (j: { title: string; job_type?: string }) => boolean): Promise<RawJob[]> {
  const out: RawJob[] = [];
  const seen = new Set<string>();
  for (const q of queries) {
    let d: any;
    try {
      d = await getJson(`https://remotive.com/api/remote-jobs?search=${encodeURIComponent(q)}&limit=100`);
    } catch {
      continue;
    }
    for (const j of d?.jobs ?? []) {
      if (seen.has(String(j.id))) continue;
      seen.add(String(j.id));
      if (!keep(j)) continue;
      out.push({
        id: `remotive-${j.id}`,
        source: "Remotive",
        sourceTrust: "board",
        title: j.title,
        company: j.company_name?.trim(),
        location: j.candidate_required_location || "Remote",
        remote: true,
        url: j.url,
        postedAt: j.publication_date,
        salary: j.salary || undefined,
        description: stripHtml(j.description) + `\nCategory: ${j.category}`,
        employmentType: j.job_type,
        locationRestrictions: j.candidate_required_location ? [j.candidate_required_location] : [],
      });
    }
  }
  return out;
}

export async function fetchJobicy(): Promise<RawJob[]> {
  const out: RawJob[] = [];
  const seen = new Set<string>();
  for (const params of ["count=100&tag=intern", "count=100&tag=internship", "count=100&tag=junior"]) {
    let d: any;
    try {
      d = await getJson(`https://jobicy.com/api/v2/remote-jobs?${params}`);
    } catch {
      continue;
    }
    for (const j of d?.jobs ?? []) {
      if (seen.has(String(j.id))) continue;
      seen.add(String(j.id));
      if (!(INTERN_RE.test(j.jobTitle) || /intern/i.test(String(j.jobType)) || /intern/i.test(String(j.jobLevel)))) continue;
      out.push({
        id: `jobicy-${j.id}`,
        source: "Jobicy",
        sourceTrust: "board",
        title: j.jobTitle,
        company: j.companyName,
        companyInfo: { logo: j.companyLogo, industry: Array.isArray(j.jobIndustry) ? j.jobIndustry.join(", ") : j.jobIndustry },
        location: j.jobGeo || "Remote",
        remote: true,
        url: j.url,
        postedAt: j.pubDate,
        salary: j.salaryMin ? `${j.salaryCurrency} ${j.salaryMin}–${j.salaryMax} / ${j.salaryPeriod}` : undefined,
        description: stripHtml(j.jobDescription || j.jobExcerpt),
        employmentType: Array.isArray(j.jobType) ? j.jobType.join(", ") : j.jobType,
        locationRestrictions: j.jobGeo ? [j.jobGeo] : [],
      });
    }
  }
  return out;
}

export async function fetchRemoteOk(): Promise<RawJob[]> {
  let d: any[];
  try {
    d = await getJson(`https://remoteok.com/api?tag=intern`);
  } catch {
    return [];
  }
  return (d ?? [])
    .filter((j) => j && j.id && INTERN_RE.test(`${j.position} ${(j.tags ?? []).join(" ")}`))
    .map((j) => ({
      id: `remoteok-${j.id}`,
      source: "Remote OK",
      sourceTrust: "board" as const,
      title: j.position,
      company: j.company,
      location: j.location || "Remote",
      remote: true,
      url: j.url,
      postedAt: j.date,
      salary: j.salary_min ? `USD ${j.salary_min}–${j.salary_max} / year` : undefined,
      description: stripHtml(j.description) + `\nTags: ${(j.tags ?? []).join(", ")}`,
      locationRestrictions: j.location ? [j.location] : [],
    }));
}
