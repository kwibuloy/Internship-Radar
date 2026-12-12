export const UA = "Mozilla/5.0 (compatible; InternshipRadar/1.0; personal job search)";

export async function getJson<T = any>(url: string, init: RequestInit = {}, timeoutMs = 20000): Promise<T> {
  try {
    return await getJsonOnce<T>(url, init, timeoutMs);
  } catch {
    await new Promise((r) => setTimeout(r, 1500));
    return getJsonOnce<T>(url, init, timeoutMs);
  }
}

async function getJsonOnce<T>(url: string, init: RequestInit, timeoutMs: number): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: ctrl.signal,
      headers: { "User-Agent": UA, Accept: "application/json", ...(init.headers || {}) },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export function stripHtml(html: string | null | undefined, max = 6000): string {
  if (!html) return "";
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|li|div|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim()
    .slice(0, max);
}

export async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

export const INTERN_RE = /\b(intern|interns|internship|internships|ojt|on[- ]the[- ]job[- ]train\w*|practicum|trainee|apprentice|summer analyst|working student|co-?op|student)\b/i;
