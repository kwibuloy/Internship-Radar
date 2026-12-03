# Internship Radar

A personal internship finder for AI and development roles. It runs on Vercel at https://internship-radar-henna.vercel.app.

- **Summer 2027:** onsite or hybrid roles in Metro Manila (your OJT needs 300+ hours and a school MOA).
- **Before summer:** remote roles only, open to applicants in the Philippines.
- Middle Eastern companies and locations are excluded.
- Every listing gets a fit score (0–100, AI/ML first, then development) and a credibility check (fees, chat-app recruiting, MLM wording, free-email recruiters, no company profile, and so on).

## How it runs

- **Automatically:** once a day at 6:00 AM Philippine time (the `daily-internship-search` schedule in `vercel.json`).
- **On demand:** the **Run search now** button on the site.
- **From your PC:** `npm run search` (add `-- --no-ai` to skip AI). Add `--env-file=.env.local` to the node command to save to the live store.

## Sources (all free)

| Source | What it covers |
|---|---|
| Kalibrr | Philippine job board (public search JSON) |
| Company career sites | Citi, P&G, Chevron, Manulife, Sun Life, Shell, Deutsche Bank, Mastercard, Salesforce, HP, DXC (Workday); Ninja Van, Tala (Lever); Xendit, HelloFresh, Cloudflare, Databricks, Anthropic, Scale AI, Adyen, Elastic, Canonical, GitLab (Greenhouse); Airwallex, OpenAI, Cohere, Notion, Mollie (Ashby); Canva (SmartRecruiters) |
| Himalayas, Remotive, Jobicy, Remote OK | Remote internships (each card links back to the original posting, as their APIs require) |
| Hand-checked watchlist | Programs that open later (Thinking Machines, Stratpoint, Accenture, DEVCON, Cisco) |

JobStreet, LinkedIn, Indeed and Prosple are not included: they block automated access or forbid it in their terms.

## Turn on the free AI review (recommended)

The AI pass reads each posting, writes a two-line summary, re-scores fit, and drops fakes the keyword rules miss. Each listing is reviewed once and the result is cached.

1. Get a free API key at https://aistudio.google.com/apikey (no card needed).
2. Add it to Vercel and redeploy:
   ```
   vercel env add GOOGLE_GENERATIVE_AI_API_KEY production
   vercel deploy --prod
   ```

Optional: set `AI_MODEL` to choose a model (default `gemini-flash-latest`). Vercel AI Gateway also works (`AI_GATEWAY=1`), but Vercel asks for a card on file first.

## Customize

- `src/lib/profile.ts`: your skills, preferred and excluded countries, Metro Manila cities.
- `src/lib/companies.ts`: companies checked directly. Add one by its board slug.
- `src/lib/watchlist.ts`: programs to keep an eye on.
- `src/lib/curated.ts`: hand-added postings.
- Optional `SEARCH_KEY` env var: requires a key for the **Run search now** button.

Saved/applied/hidden marks are stored in your browser only.
