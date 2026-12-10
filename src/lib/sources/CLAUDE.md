# Job sources

- One file per kind of source. Each exports `fetchX(): Promise<RawJob[]>` and is registered in `../search.ts` via `track(...)`.
- Use `getJson` from `util.ts` (timeout + one retry). Never throw out of a source; return what you have.
- Keep only internship-type titles here (`INTERN_RE`); leave tech/location/credibility decisions to `../filter.ts`.
- `sourceTrust`: `official` = the company's own hiring system, `verified-board` = board marks the business verified, `board` = anything else.
- Remote jobs: put the countries applicants may live in into `locationRestrictions`, or the filter treats the location as the restriction.
- Company boards (Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Oracle) are configured in `../companies.ts`, not here.
  Before adding one, check that the slug answers: `curl https://api.lever.co/v0/postings/<slug>?mode=json`, etc.
- Workday: same-server companies run sequentially (429s). Search first, fetch details only for Philippine-looking postings.
- `imported.ts` parses cards sent by the browser bookmarklet (`../bookmarklet.ts`). Prosple cards are "Company | Title | … | Location".
- `vaSources.ts` reuses the Himalayas/Workable/Kalibrr/Remotive searches with VA queries and reads We Work Remotely RSS.
  `search.ts` routes VA titles (`isVaRole`) to `evaluateVa` in `../va.ts`; everything else goes to `../filter.ts`.
- Free APIs that ask for credit (Himalayas, Remotive, Jobicy, Remote OK) are credited by linking each card to the original posting.
