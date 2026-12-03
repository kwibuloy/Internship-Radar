---
name: deploy
description: Build, deploy Internship Radar to Vercel production, and refresh the live results.
---

1. Run `npx tsc --noEmit`, `npm run lint` and `npm run build`; fix anything that fails.
2. If a new env var is needed, add it with `vercel env add <NAME> production` (never print secret values in chat).
3. Deploy: `vercel deploy --prod --yes`.
4. Refresh results: `curl -s -X POST -m 300 https://internship-radar-henna.vercel.app/api/search` and check that every source in `sourceStats` is `ok` with a sensible count.
5. Open the site and confirm the tabs show jobs (`mcp__Claude_Browser__navigate` + `get_page_text`).
6. Overwrite PROGRESS.md with the new state.
