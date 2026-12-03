import type { Snapshot } from "./types.ts";
import type { ImportedJob } from "./sources/imported.ts";

// Saves search results and imported listings. On Vercel it uses private Vercel Blob files (free tier);
// locally it falls back to the data/ folder.
const blobOn = () => !!process.env.BLOB_READ_WRITE_TOKEN;

async function readJson<T>(name: string): Promise<T | null> {
  try {
    if (blobOn()) {
      const { get } = await import("@vercel/blob");
      const res = await get(`internship-radar/${name}`, { access: "private", useCache: false });
      if (!res) return null;
      return JSON.parse(await new Response(res.stream).text());
    }
    const fs = await import("node:fs/promises");
    return JSON.parse(await fs.readFile(`${process.cwd()}/data/${name}`, "utf8"));
  } catch {
    return null;
  }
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
