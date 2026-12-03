---
name: add-source
description: Add a new job source or company hiring board to the Internship Radar search.
---

1. Decide the kind: a company on Greenhouse/Lever/Ashby/Workday/SmartRecruiters/Oracle → step 2; a new job board with a public JSON API → step 3; a board that blocks bots → stop and use the browser import instead (see the import-boards skill).
2. Company board: confirm the slug returns JSON with `curl` (e.g. `https://boards-api.greenhouse.io/v1/boards/<slug>/jobs`), then add an entry to `src/lib/companies.ts` with HQ, industry, size, website and a one-line description. Go to step 5.
3. New board: create `src/lib/sources/<name>.ts` following `src/lib/sources/CLAUDE.md` (export `fetchX(): Promise<RawJob[]>`, use `getJson`, keep only internship titles, set `sourceTrust` and `locationRestrictions`).
4. Register it in `src/lib/search.ts` with `track("<Name>", fetchX)`.
5. Run `npm run search -- --no-ai < /dev/null` and check the source's count and timing lines, plus a few kept jobs.
6. Run `npx tsc --noEmit` and `npm run lint`.
7. Add a line to `docs/decisions.md` if the source needed a special approach, then deploy (deploy skill).
