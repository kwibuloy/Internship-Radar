import type { Snapshot } from "./types.ts";
import type { ImportedJob } from "./sources/imported.ts";
import { mergeChecks, type Checks } from "./openCheck.ts";

// Saves search results and imported listings. On Vercel it uses private Vercel Blob files (free tier);
// locally it falls back to the data/ folder.
const blobOn = () => !!process.env.BLOB_READ_WRITE_TOKEN;

// Blob reads right after a write can briefly fail or come back cut off, so a read is retried before giving up.
// This matters because the home page caches whatever it reads for up to a day.
async function readJson<T>(name: string): Promise<T | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (blobOn()) {
        const { get } = await import("@vercel/blob");
        const res = await get(`internship-radar/${name}`, { access: "private", useCache: false });
        if (!res) return null; // the file doesn't exist yet
        return JSON.parse(await new Response(res.stream).text());
      }
      const fs = await import("node:fs/promises");
      return JSON.parse(await fs.readFile(`${process.cwd()}/data/${name}`, "utf8"));
    } catch {
      if (!blobOn()) return null;
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
  }
  return null;
}

async function writeJson(name: string, value: unknown): Promise<void> {
  const body = JSON.stringify(value);
  if (blobOn()) {
    const { put } = await import("@vercel/blob");
    await put(`internship-radar/${name}`, body, { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json" });
    return;
  }
  const fs = await import("node:fs/promises");
  await fs.mkdir(`${process.cwd()}/data`, { recursive: true });
  await fs.writeFile(`${process.cwd()}/data/${name}`, body);
}

export const loadSnapshot = () => readJson<Snapshot>("snapshot.json");
export const saveSnapshot = (s: Snapshot) => writeJson("snapshot.json", s);
export const loadImported = async () => (await readJson<ImportedJob[]>("imported.json")) ?? [];
export const saveImported = (jobs: ImportedJob[]) => writeJson("imported.json", jobs);
export const loadChecks = async () => (await readJson<Checks>("checks.json")) ?? {};
// Re-reads before writing, because a tap on the page and the scheduled recheck can finish around the same time.
export const addChecks = async (fresh: Checks) => {
  const all = mergeChecks(await loadChecks(), fresh);
  await writeJson("checks.json", all);
  return all;
};
