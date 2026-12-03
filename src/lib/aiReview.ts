import { generateText, Output, type LanguageModel } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import type { Job } from "./types.ts";
import { profile } from "./profile.ts";
import { mapLimit } from "./sources/util.ts";

// Optional "smart" pass, free either way:
//  1. GOOGLE_GENERATIVE_AI_API_KEY: a free Google AI Studio key (no card needed). Used first.
//  2. Vercel AI Gateway (AI_GATEWAY_API_KEY, or automatic on Vercel): free monthly credits, but Vercel
//     asks for a card on file before it serves requests. Set AI_GATEWAY=1 to opt in.
// Without either, the keyword scorer alone is used.
const googleOn = () => !!process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const gatewayOn = () => !!process.env.AI_GATEWAY_API_KEY || (process.env.AI_GATEWAY === "1" && !!process.env.VERCEL_OIDC_TOKEN);
export const aiEnabled = () => googleOn() || gatewayOn();

function models(): LanguageModel[] {
  if (googleOn()) {
    const preferred = process.env.AI_MODEL || "gemini-flash-latest";
    return [google(preferred), google("gemini-2.5-flash")];
  }
  return [process.env.AI_MODEL || "anthropic/claude-haiku-5.5"];
}

const Review = z.object({
  reviews: z.array(
    z.object({
      id: z.string(),
      keep: z.boolean().describe("false if it is not really a tech internship, not open to this student, or looks like a scam"),
      fit: z.number().min(0).max(100).describe("How well it fits the student's goals (AI + development first)"),
      aiRelated: z.number().min(0).max(10),
      credibility: z.enum(["high", "medium", "low"]),
      concerns: z.array(z.string()).describe("Short scam warnings or eligibility problems; empty if none"),
      summary: z.string().describe("1–2 plain sentences: what the intern would actually do, and anything notable (pay, timing, OJT)"),
    }),
  ),
});

const PROMPT_HEAD = `You screen internship postings for a Filipino 3rd-year BS Computer Science student (${profile.program}, ${profile.school}).
Goals: development and AI/ML roles first; roles that can branch into other tech specializations are fine. He is willing to learn skills he lacks.
Rules:
- Summer 2027 internships must be onsite or hybrid in Metro Manila, need at least ${profile.ojtHoursRequired} hours and a school MOA (note it if the posting rules that out).
- Internships before summer 2027 must be fully remote and open to someone living in the Philippines.
- Prefer companies from the Philippines, Singapore, Australia, the US and Europe. Reject Middle Eastern companies.
- Check credibility: is this a real company? Watch for fees, chat-app recruiting, vague duties, personal-data harvesting, MLM, or "data entry" bait.
- Paid internships rank higher; unpaid is acceptable for remote.
His skills: ${profile.skills.slice(0, 40).join(", ")}.
Review each posting below and return one review per id.`;

export type AiReview = z.infer<typeof Review>["reviews"][number];

// `cache` holds reviews from earlier runs, so each listing is only sent to the AI once.
export async function aiReview(
  jobs: Job[],
  cache: Record<string, AiReview> = {},
  maxJobs = 80,
): Promise<{ jobs: Job[]; reviewed: number; dropped: Job[]; cache: Record<string, AiReview> }> {
  const byId = new Map<string, AiReview>(Object.entries(cache).filter(([id]) => jobs.some((j) => j.id === id)));
  const target = aiEnabled() ? jobs.filter((j) => !byId.has(j.id)).slice(0, maxJobs) : [];
  const batches: Job[][] = [];
  for (let i = 0; i < target.length; i += 8) batches.push(target.slice(i, i + 8));

  const candidates = target.length ? models() : [];
  let modelIdx = 0;
  // Three batches at a time keeps us inside free-tier rate limits.
  await mapLimit(batches, 3, async (batch) => {
      const body = batch
        .map(
          (j) =>
            `### id: ${j.id}\nTitle: ${j.title}\nCompany: ${j.company}${j.companyInfo?.hq ? ` (HQ: ${j.companyInfo.hq})` : ""}\nCompany profile: ${(j.companyInfo?.description ?? "none").slice(0, 400)}\nSource: ${j.source}\nLocation: ${j.location} | remote=${j.remote} hybrid=${!!j.hybrid}\nPay: ${j.salary ?? "not stated"}\nPosted: ${j.postedAt ?? "?"} Deadline: ${j.deadline ?? "?"}\nDescription:\n${j.description.slice(0, 2200)}`,
        )
        .join("\n\n");
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const { output } = await generateText({
            model: candidates[modelIdx],
            output: Output.object({ schema: Review }),
            prompt: `${PROMPT_HEAD}\n\n${body}`,
            maxRetries: 2,
          });
          for (const r of output.reviews) byId.set(r.id, r);
          return;
        } catch (e) {
          const m = (e as Error).message;
          console.error("AI review batch failed:", m.slice(0, 200));
          // If the preferred model doesn't exist, fall back to the next one; otherwise give up on this batch.
          if (/not found|unsupported|404/i.test(m) && modelIdx < candidates.length - 1) modelIdx++;
          else return;
        }
      }
  });

  const kept: Job[] = [];
  const dropped: Job[] = [];
  for (const j of jobs) {
    const r = byId.get(j.id);
    if (!r) {
      kept.push(j);
      continue;
    }
    const merged: Job = {
      ...j,
      score: Math.round(j.score * 0.45 + r.fit * 0.55),
      aiScore: Math.round((j.aiScore + r.aiRelated) / 2),
      aiSummary: r.summary,
      credibility: {
        level: worst(j.credibility.level, r.credibility),
        reasons: j.credibility.reasons,
        redFlags: [...j.credibility.redFlags, ...r.concerns],
      },
    };
    (r.keep ? kept : dropped).push(merged);
  }
  return { jobs: kept, reviewed: byId.size, dropped, cache: Object.fromEntries(byId) };
}

function worst(a: "high" | "medium" | "low", b: "high" | "medium" | "low") {
  const rank = { high: 2, medium: 1, low: 0 };
  return rank[a] < rank[b] ? a : b;
}
