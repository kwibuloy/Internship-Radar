# Progress (overwrite each session)

_Last updated: 2026-12-03_

## Current state
- Live at https://internship-radar-henna.vercel.app (Vercel project `internship-radar`, team `kwibs`); code on GitHub `kwibuloy/Internship-Radar` (public), branch `main`.
- Gamified bento iOS redesign is live: top pick + next best, weekly goal ring, streak, new-since-visit, closing soon, road-to-OJT pipeline with badges, sticky segmented tabs, filter chips, compact cards, detail sheet.
- Review fixes are live: whole-word AI matching, OJT-fit, night-shift/ASAP/low-info/IT-support flags, paid-intern companies, work-auth and "Remote - US" rejection, rejection reasons + source warnings in the footer, 10-minute search cooldown.
- Board sync is one bookmark click per site (no key). Tested on Prosple: 272 listings in one sweep. JobStreet sweep is written but untested (the browser couldn't open JobStreet this session); it falls back to reading the open page.
- Home page data is cached and revalidated by the search/import routes.
- `npm run check` passes (25 tests). AI review still off (no Gemini key).
- Git: this folder is on `dev`. GitHub `main` was rewound to the initial commit on 2026-12-03 and gets one queued commit per day:
  run `npm run publish:next` daily (`-- --status` shows the queue). Backup of the pre-split history: branch `backup-2026-12-03`.

## Next steps
1. Test the JobStreet sweep and the LinkedIn/Indeed page mode with the real bookmark.
2. Add the user's free Gemini key (aistudio.google.com/apikey) and redeploy so the AI review runs.
3. Sync application tracking across devices (e.g. a private sync code → Blob file), since it lives in one browser today.
4. Coverage: more PH employers/programs (Maya, UnionBank, DOST-ASTI, DICT) as company boards or watchlist entries.
5. Optional: alert when a source fails twice (email via a free tier), migrate the schedule to a private function target.

## Blockers
- Gemini key must come from the user.
- Watchlist programs (Thinking Machines, Stratpoint, Accenture) usually open Feb–May 2027.
