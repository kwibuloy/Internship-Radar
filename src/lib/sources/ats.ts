import type { RawJob } from "../types.ts";
import { atsCompanies, type AtsCompany } from "../companies.ts";
import { getJson, stripHtml, mapLimit, INTERN_RE } from "./util.ts";
import { VA_TITLE_RE } from "../va.ts";

// Company boards are read for internships and for remote VA roles (the /va section).
const keepTitle = (t: string) => INTERN_RE.test(t) || VA_TITLE_RE.test(t);

// Pulls openings straight from each company's own hiring system (Greenhouse, Lever, Ashby, Workday, SmartRecruiters).
// Only internship-type roles are kept.

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PH_RE = /philippin|manila|makati|taguig|bgc|pasig|quezon|ortigas|cebu|remote|apac|asia|anywhere|worldwide|global/i;

async function greenhouse(c: AtsCompany): Promise<RawJob[]> {
  const d = await getJson(`https://boards-api.greenhouse.io/v1/boards/${c.slug}/jobs?content=true`);
  return (d.jobs ?? [])
    .filter((j: any) => keepTitle(j.title))
    .map((j: any) => ({
      id: `gh-${c.slug}-${j.id}`,
      source: `${c.name} careers (Greenhouse)`,
      sourceTrust: "official" as const,
      title: j.title,
      company: c.name,
      companyInfo: c.info,
      location: j.location?.name ?? "",
      remote: /remote/i.test(j.location?.name ?? ""),
      url: j.absolute_url,
      postedAt: j.updated_at,
      description: stripHtml(decodeEntities(j.content ?? "")),
    }));
}

function decodeEntities(s: string) {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
}

async function lever(c: AtsCompany): Promise<RawJob[]> {
  const d: any[] = await getJson(`https://api.lever.co/v0/postings/${c.slug}?mode=json`);
  return d
    .filter((j) => keepTitle(j.text) || /intern/i.test(j.categories?.commitment ?? ""))
    .map((j) => ({
      id: `lever-${c.slug}-${j.id}`,
      source: `${c.name} careers (Lever)`,
      sourceTrust: "official" as const,
      title: j.text,
      company: c.name,
      companyInfo: c.info,
      location: [j.categories?.location, ...(j.categories?.allLocations ?? [])].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join("; "),
      remote: j.workplaceType === "remote",
      hybrid: j.workplaceType === "hybrid",
      url: j.hostedUrl,
      postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : undefined,
      salary: j.salaryRange ? `${j.salaryRange.currency} ${j.salaryRange.min}–${j.salaryRange.max} / ${j.salaryRange.interval}` : undefined,
      description: (j.descriptionPlain ?? "") + "\n" + (j.lists ?? []).map((l: any) => `${l.text}: ${stripHtml(l.content)}`).join("\n"),
      employmentType: j.categories?.commitment,
    }));
}

async function ashby(c: AtsCompany): Promise<RawJob[]> {
  const d = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${c.slug}?includeCompensation=true`);
  return (d.jobs ?? [])
    .filter((j: any) => keepTitle(j.title) || j.employmentType === "Intern")
    .map((j: any) => ({
      id: `ashby-${c.slug}-${j.id}`,
      source: `${c.name} careers (Ashby)`,
      sourceTrust: "official" as const,
      title: j.title,
      company: c.name,
      companyInfo: c.info,
      location: [j.location, ...(j.secondaryLocations ?? []).map((s: any) => s.location)].filter(Boolean).join("; "),
      remote: !!j.isRemote || j.workplaceType === "Remote",
      hybrid: j.workplaceType === "Hybrid",
      url: j.jobUrl,
      postedAt: j.publishedAt,
      salary: j.compensation?.compensationTierSummary || undefined,
      description: j.descriptionPlain ?? stripHtml(j.descriptionHtml),
      employmentType: j.employmentType,
    }));
}

async function smartrecruiters(c: AtsCompany): Promise<RawJob[]> {
  const d = await getJson(`https://api.smartrecruiters.com/v1/companies/${c.slug}/postings?q=intern&limit=100`);
  const items: any[] = (d.content ?? []).filter((j: any) => INTERN_RE.test(j.name));
  return Promise.all(
    items.map(async (j) => {
      let description = "";
      try {
        const det = await getJson(`https://api.smartrecruiters.com/v1/companies/${c.slug}/postings/${j.id}`);
        const s = det.jobAd?.sections ?? {};
        description = stripHtml([s.jobDescription?.text, s.qualifications?.text, s.additionalInformation?.text].join("\n"));
      } catch {}
      const loc = j.location ?? {};
      return {
        id: `sr-${c.slug}-${j.id}`,
        source: `${c.name} careers (SmartRecruiters)`,
        sourceTrust: "official" as const,
        title: j.name,
        company: c.name,
        companyInfo: c.info,
        location: [loc.city, loc.region, loc.country?.toUpperCase()].filter(Boolean).join(", "),
        country: loc.country,
        remote: !!loc.remote,
        hybrid: !!loc.hybrid,
        url: `https://jobs.smartrecruiters.com/${c.slug}/${j.id}`,
        postedAt: j.releasedDate,
        description,
        employmentType: j.typeOfEmployment?.label,
      } satisfies RawJob;
    }),
  );
}

async function workday(c: AtsCompany): Promise<RawJob[]> {
  const w = c.workday!;
  const base = `https://${w.host}/wday/cxs/${w.tenant}/${w.site}`;
  const found = new Map<string, any>();
  for (const searchText of ["intern philippines", "internship philippines", "summer analyst philippines", "intern manila"]) {
    try {
      const d = await getJson(`${base}/jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appliedFacets: {}, limit: 20, offset: 0, searchText }),
      });
      for (const p of d.jobPostings ?? []) if (INTERN_RE.test(p.title)) found.set(p.externalPath, p);
    } catch {}
    await sleep(400);
  }
  const out: RawJob[] = [];
  for (const [path, p] of found) {
    // Skip obvious non-Philippine postings before asking for details (Workday rate-limits detail calls).
    const lt = p.locationsText ?? "";
    if (!/\d+ locations/i.test(lt) && !PH_RE.test(`${lt} ${p.title}`)) continue;
    await sleep(500);
    let det: any = {};
    try {
      det = (await getJson(`${base}${path}`)).jobPostingInfo ?? {};
    } catch (e) {
      // Keep the listing without details rather than stalling the whole search.
      console.warn(`Workday detail skipped for ${c.name} ${path}: ${(e as Error).message}`);
    }
    const location = [det.location, ...(det.additionalLocations ?? [])].filter(Boolean).join("; ") || p.locationsText || "";
    if (!PH_RE.test(location + " " + p.title)) continue;
    out.push({
      id: `wd-${w.tenant}-${path.split("_").pop()}`,
      source: `${c.name} careers (Workday)`,
      sourceTrust: "official",
      title: p.title,
      company: c.name,
      companyInfo: c.info,
      location,
      country: det.country?.descriptor,
      remote: /remote/i.test(det.remoteType ?? location),
      hybrid: /hybrid/i.test(det.remoteType ?? ""),
      url: det.externalUrl ?? `https://${w.host}/${w.site}${path}`,
      postedAt: det.startDate,
      deadline: det.endDate,
      description: stripHtml(det.jobDescription),
      employmentType: det.timeType,
    });
  }
  return out;
}

// Oracle Recruiting Cloud (used by JPMorgan and other large employers).
async function oracle(c: AtsCompany): Promise<RawJob[]> {
  const o = c.oracle!;
  const api = `https://${o.host}/hcmRestApi/resources/latest`;
  const found = new Map<string, any>();
  for (const kw of ["intern philippines", "summer analyst philippines", "internship manila"]) {
    try {
      const d = await getJson(
        `${api}/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList&finder=findReqs;siteNumber=${o.siteNumber},keyword=%22${encodeURIComponent(kw)}%22,limit=50`,
      );
      for (const r of d.items?.[0]?.requisitionList ?? []) if (INTERN_RE.test(r.Title) && r.PrimaryLocationCountry === "PH") found.set(r.Id, r);
    } catch {}
  }
  const out: RawJob[] = [];
  for (const r of found.values()) {
    let det: any = {};
    try {
      det = (await getJson(`${api}/recruitingCEJobRequisitionDetails?expand=all&onlyData=true&finder=ById;Id=%22${r.Id}%22,siteNumber=${o.siteNumber}`)).items?.[0] ?? {};
    } catch {}
    out.push({
      id: `oracle-${c.slug}-${r.Id}`,
      source: `${c.name} careers (Oracle)`,
      sourceTrust: "official",
      title: r.Title,
      company: c.name,
      companyInfo: c.info,
      location: r.PrimaryLocation,
      country: "Philippines",
      remote: /remote/i.test(r.WorkplaceType ?? ""),
      hybrid: /hybrid/i.test(r.WorkplaceType ?? ""),
      url: `${o.jobUrl}${r.Id}`,
      postedAt: det.ExternalPostedStartDate ?? r.PostedDate,
      deadline: det.ExternalPostedEndDate ?? undefined,
      description: stripHtml([det.ExternalDescriptionStr ?? r.ShortDescriptionStr, det.ExternalResponsibilitiesStr, det.ExternalQualificationsStr].join("\n")),
      employmentType: det.RequisitionType,
    });
  }
  return out;
}

const handlers = { greenhouse, lever, ashby, workday, smartrecruiters, oracle };

export async function fetchAts(): Promise<{ jobs: RawJob[]; errors: string[] }> {
  const errors: string[] = [];
  const run = async (c: AtsCompany) => {
    try {
      return await handlers[c.ats](c);
    } catch (e: any) {
      errors.push(`${c.name}: ${e.message}`);
      return [];
    }
  };
  // Workday rate-limits per server, so companies on the same Workday server run one after another,
  // while different servers (and all other boards) run in parallel.
  const wdGroups = new Map<string, AtsCompany[]>();
  for (const c of atsCompanies.filter((c) => c.ats === "workday")) {
    const server = c.workday!.host.split(".").slice(-3).join(".");
    wdGroups.set(server, [...(wdGroups.get(server) ?? []), c]);
  }
  const lists = await Promise.all([
    ...[...wdGroups.values()].map((group) => mapLimit(group, 1, run)),
    mapLimit(atsCompanies.filter((c) => c.ats !== "workday"), 6, run),
  ]);
  return { jobs: lists.flat(2), errors };
}
