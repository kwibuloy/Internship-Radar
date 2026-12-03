# App (pages and API routes)

- `page.tsx` reads the saved snapshot on each request (`connection()` inside `<Suspense>`); `radar.tsx` is the client UI.
- Saved/applied/hidden marks and keys live in the browser's localStorage only. There are no user accounts.
- API routes: `api/search` (Run search button, optional `SEARCH_KEY`), `api/scheduled-search` (daily schedule, needs `CRON_SECRET`),
  `api/import` (bookmarklet, needs `IMPORT_KEY`, answers CORS because it is called from other sites).
- Long routes set `export const maxDuration`. Route segment `dynamic` is not allowed (Cache Components).
- Read `node_modules/next/dist/docs/` before using a Next.js API you haven't used in this repo.
