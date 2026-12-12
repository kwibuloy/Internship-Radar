# Progress (overwrite each session)

_Last updated: 2026-12-12_

## Current state
- Live at https://internship-radar-henna.vercel.app (Vercel project `internship-radar`, team `kwibs`); code on GitHub `kwibuloy/Internship-Radar` (public), branch `main`.
- Gamified bento iOS redesign is live: top pick + next best, weekly goal ring, streak, new-since-visit, closing soon, road-to-OJT pipeline with badges, sticky segmented tabs, filter chips, compact cards, detail sheet.
- Review fixes are live: whole-word AI matching, OJT-fit, night-shift/ASAP/low-info/IT-support flags, paid-intern companies, work-auth and "Remote - US" rejection, rejection reasons + source warnings in the footer, 10-minute search cooldown.
- Board sync is one bookmark click per site (no key). Tested on Prosple: 272 listings in one sweep. JobStreet sweep is written but untested (the browser couldn't open JobStreet this session); it falls back to reading the open page.
- Home page data is cached and revalidated by the search/import routes.
- VA Garden (`/va`) is live: ~1.9k remote paid VA jobs (Tech / Office & support / Marketing) from Himalayas, Workable, Kalibrr,
  Remotive, We Work Remotely, Hire Hangar, plus OnlineJobs.ph and JobStreet VA pages through the bookmark. Pink pixel-art look,
  text in the user's voice, no goal/badges (user removed them). Saved/applied marks use separate `va-*` localStorage keys.
  Audited 2026-12-12 from 320px phones to iPad landscape: `hero.tsx` keeps each decoration in its own lane and is shared with
  `skeleton.tsx`; loading, empty, no-data, error (`error.tsx`), busy and undo states all exist.
- Closed VA posts are taken off the list (`src/lib/openCheck.ts`, verdicts in `checks.json`): OnlineJobs.ph and Workable pages are
  rechecked every 2 hours (48 a run, `/api/check-open`) and again when she opens a job; Himalayas jobs are compared with the employer's
  own board on every search. Her saved/applied jobs stay in My jobs with "Might be closed".
- `npm run check` passes (41 tests). AI review still off (no Gemini key).
- Git: this folder is on `dev`. GitHub `main` was rewound to the initial commit on 2026-12-03 and gets one queued commit per day:
  run `npm run publish:next` daily (`-- --status` shows the queue). Backup of the pre-split history: branch `backup-2026-12-03`.

## Next steps
0. New OnlineJobs.ph posts still come only from the bookmark sweep. The live server CAN read the site (tested 2026-12-12), so a daily
   server sweep would stop the list from shrinking. JobStreet can't be rechecked from the server; unseen posts drop off after 14 days.
1. Test the JobStreet sweep and the LinkedIn/Indeed page mode with the real bookmark.
2. Add the user's free Gemini key (aistudio.google.com/apikey) and redeploy so the AI review runs.
3. Sync application tracking across devices (e.g. a private sync code → Blob file), since it lives in one browser today.
4. Coverage: more PH employers/programs (Maya, UnionBank, DOST-ASTI, DICT) as company boards or watchlist entries.
5. Optional: alert when a source fails twice (email via a free tier), migrate the schedule to a private function target.

## Blockers
- Gemini key must come from the user.
- Watchlist programs (Thinking Machines, Stratpoint, Accenture) usually open Feb–May 2027.
