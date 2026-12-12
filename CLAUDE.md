@AGENTS.md

# Internship Radar

A personal internship finder for one 3rd-year CS student (DLSU-D). It pulls free job sources daily, filters to tech internships
(AI/ML first, then dev), applies the student's location and timing rules, scores fit and credibility, and shows results at
https://internship-radar-henna.vercel.app.
Stack: Next.js 16 (App Router, Cache Components on), React 19, TypeScript, Tailwind 4, AI SDK 7 + Google Gemini (optional), Vercel Blob, Vercel Schedules.

## Commands
- Install: `npm install`
- Dev server: `npm run dev` (http://localhost:3000)
- Run the search locally (writes `data/snapshot.json`): `npm run search` · skip AI: `npm run search -- --no-ai`
- Run against the LIVE Blob store: `node --env-file=.env.local scripts/search.ts` (overwrites production results)
- Lint: `npm run lint` · Type check: `npm run typecheck` · Tests: `npm test` (node:test, `tests/*.test.ts`) · All three: `npm run check`
- Build: `npm run build`
- Review agents (`.claude/agents/`): `tech-intern-reviewer` (what the product lacks), `dashboard-ux-specialist` (gamified bento iOS UI audit).
- Hook: `.claude/settings.json` runs lint (edited file), type check and tests after every .ts/.tsx edit; fix what it reports.
- Deploy: `vercel deploy --prod --yes` · Trigger a live run: `curl -X POST https://internship-radar-henna.vercel.app/api/search`

## Rules for the search (the user's requirements)
- Summer 2027: onsite/hybrid in Metro Manila only; school needs ≥300 hours and an MOA. Before summer: fully remote only.
- Tech roles only, AI/ML first. Paid preferred. Prefer PH, SG, AU, US, EU companies; exclude Middle Eastern companies/locations.
- Credibility: only severe signs (fees, IDs before interview, MLM/forex) mark a job "Be careful". Don't be stricter than that.
- Zero cost: no paid APIs. All profile/preferences live in `src/lib/profile.ts`.
- VA Garden (`/va`, `src/lib/va.ts`): remote VA jobs for the user's girlfriend. Remote only, paid only, any start, full/part-time/project,
  open to PH; ranked by pay ($/hr estimate), trust, freshness. Tech VA kept separate. Pink pixel-art look (sprites drawn in `src/app/va/pixel.tsx`, no emojis), written in the
  user's own voice to her, kept simple for a non-technical reader.

## Code style
- Relative imports inside `src/lib`, `scripts` and `tests` use explicit `.ts` extensions (they run with Node type stripping).
- Browser storage goes through `src/lib/useStored.ts` (no setState-in-effect); `any` is allowed only in `src/lib/sources/`.
- Every job source returns `RawJob[]` (`src/lib/types.ts`); filtering/scoring happens only in `src/lib/filter.ts`.
- Comments explain why, in plain words. No new files when an existing one fits.

## Gotchas
- Never edit regexes with Python/sed heredocs: `\b` became a backspace character twice. Use the Edit tool.
- Shell commands that read stdin (`cat > f` without input) hang; pass `< /dev/null` to node scripts.
- Cache Components is on: `export const dynamic` breaks the build. Use `await connection()` inside `<Suspense>`.
- React 19 blocks `javascript:` hrefs in JSX; the bookmarklet link is set through a ref (`src/app/import/page.tsx`).
- Workday returns HTTP 429 when hit fast. Companies on the same Workday server run one at a time; failed details are reused from the last snapshot.
- Don't scrape JobStreet, Prosple, LinkedIn or Indeed from the server (they block bots; the auto-mode classifier denies it). Use the browser import (`/import` bookmarklet).
- OnlineJobs.ph may be read from the server, 5 seconds between requests (its robots.txt). Himalayas answers 403 on job pages: use its API only.
- Workable's public search hides some jobs, so "not in search" doesn't mean closed. Use the employer's widget feed (429s on bursts).
- Vercel AI Gateway needs a credit card even for free credits. The free AI path is `GOOGLE_GENERATIVE_AI_API_KEY`.
- Middle East exclusion applies to company HQ and job location only, not to remote eligibility lists that include the Philippines.
- Functions time out at 300s; a full run takes ~40–80s on Vercel (slower locally because of 429s).
- The home page is cached under the `radar-data` tag; only the API routes revalidate it. A local live run
  (`--env-file=.env.local`) updates Blob but the page stays stale until the next search/import or deploy.
- Env vars: `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`, `IMPORT_KEY` (set); `GOOGLE_GENERATIVE_AI_API_KEY`, `SEARCH_KEY` (not set).

## Working rules
1. Read PROGRESS.md at the start of each session.
2. Don't write docs that repeat what the code says. Record only the why, the gotchas and the commands.
3. Anti-bloat: update existing files instead of making new ones. Replace outdated info.
4. Search the code for what you need. Don't read whole folders.
5. Run tests and lint before saying a task is done. Commit small logical commits on `dev` (never .env* or data/); never push `dev`
   or `main` directly. GitHub (https://github.com/kwibuloy/Internship-Radar, public) gets one commit per day via
   `npm run publish:next` (worktree `../internship-radar-publish` holds `main`). No Co-Authored-By or Claude attribution lines,
   and never add Claude as a collaborator.
6. At the end of each session, overwrite PROGRESS.md and add new decisions to docs/decisions.md.
7. If Claude Code has memory files for this project stored elsewhere, move the useful parts into these files.
