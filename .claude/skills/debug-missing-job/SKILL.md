---
name: debug-missing-job
description: Find out why a specific internship is missing from the Radar (not fetched, filtered out, or deduped).
---

1. Get the posting's URL, company and title from the user.
2. Check it was fetched: write a throwaway script in `scripts/` that calls the relevant `fetchX()` and greps for the title; run it with `node scripts/<file>.ts < /dev/null`, then delete it.
3. If it wasn't fetched: check the source's search terms (`INTERN_RE` in `src/lib/sources/util.ts`, query lists in the source file) or whether the company is in `src/lib/companies.ts`.
4. If it was fetched, run `evaluate(job)` from `src/lib/filter.ts` on it and read the `rejected` reason.
5. Common causes: title not matched by `TECH_TITLE`/`NON_TECH_TITLE`; location not in `profile.metroManila`; remote job with a restriction list that excludes the Philippines; early-start (`EARLY_RE`) sent to "other"; dedupe merged it with another board's copy (`dedupeKey` in `src/lib/search.ts`).
6. Fix the rule with the Edit tool (not heredocs: regex escapes break), rerun the search, and confirm nothing else that was kept disappears.
7. Run `npx tsc --noEmit` and `npm run lint`, then deploy.
