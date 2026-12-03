---
name: import-boards
description: Sweep Prosple and JobStreet (and optionally LinkedIn/Indeed) in the built-in browser and send their listings to the Radar.
---

1. Generate the import script: `node --env-file=.env.local scripts/print-bookmarklet-test.ts < /dev/null > <scratchpad>/bm.js` (never paste the key into chat text).
2. For each page in the `BOARDS` list in `src/app/import/page.tsx` (and `?start=20,40,60` on Prosple, `?page=2` on JobStreet):
   navigate in the built-in browser, wait ~3 seconds for the cards to render, then run the script with `javascript_tool`.
3. Each run returns `{received, parsed, added, filteredOut}`. If `received` is 0, the page hadn't rendered or the site changed its markup: inspect one card and update the extractor in `src/lib/bookmarklet.ts`.
4. Afterwards, spot-check the new matches on the live site (Summer 2027 and Remote tabs).
5. Note in PROGRESS.md which boards were swept and when.
