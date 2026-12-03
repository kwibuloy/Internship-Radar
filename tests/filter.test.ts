import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate } from "../src/lib/filter.ts";
import type { RawJob } from "../src/lib/types.ts";

const NOW = new Date("2026-12-01T00:00:00Z");
const LONG = "Build Python and React features, train machine learning models, and ship APIs with the engineering team. ".repeat(5);

function job(over: Partial<RawJob>): RawJob {
  return {
    id: "t-1",
    source: "Test board",
    sourceTrust: "board",
    title: "Software Engineer Intern",
    company: "Acme",
    companyInfo: { description: "A software company. ".repeat(20) },
    location: "Makati, Metro Manila, Philippines",
    remote: false,
    url: "https://example.com/job",
    postedAt: "2026-11-20T00:00:00Z",
    description: LONG,
    ...over,
  };
}

const track = (j: RawJob) => {
  const r = evaluate(j, NOW);
  return "rejected" in r ? `rejected: ${r.rejected}` : r.track;
};

test("onsite Metro Manila internship goes to the summer track", () => {
  assert.equal(track(job({})), "summer-manila");
});

test("onsite Manila role starting in January goes to 'other'", () => {
  assert.equal(track(job({ title: "[January 2027 Start Date] Software Engineering Internship" })), "other");
});

test("onsite outside Metro Manila is rejected", () => {
  assert.match(track(job({ location: "Cebu City, Philippines" })), /rejected/);
});

test("remote job open to the Philippines is kept, US-only remote is rejected", () => {
  assert.equal(track(job({ remote: true, location: "Remote", locationRestrictions: ["Philippines"] })), "remote-now");
  assert.match(track(job({ remote: true, location: "Remote", locationRestrictions: ["United States"] })), /rejected/);
});

test("remote eligibility list that includes the Middle East and the Philippines is kept", () => {
  const j = job({ remote: true, location: "Remote", locationRestrictions: ["Philippines", "United Arab Emirates", "Singapore"] });
  assert.equal(track(j), "remote-now");
});

test("company headquartered in the Middle East is rejected", () => {
  assert.match(track(job({ companyInfo: { hq: "United Arab Emirates" } })), /Middle East/);
});

test("non-tech and non-internship roles are rejected; cybersecurity counts as tech", () => {
  assert.match(track(job({ title: "Marketing Intern" })), /not a tech role/);
  assert.match(track(job({ title: "Senior Software Engineer" })), /not an internship/);
  assert.equal(track(job({ title: "Cybersecurity Intern" })), "summer-manila");
});

test("expired postings are rejected", () => {
  assert.match(track(job({ deadline: "2026-11-01T00:00:00Z" })), /deadline/);
});

test("credibility: a fee is severe, a single free-email address is not", () => {
  const fee = evaluate(job({ description: LONG + " A training fee of PHP 500 is required." }), NOW);
  const gmail = evaluate(job({ description: LONG + " Send your CV to acme.hr@gmail.com." }), NOW);
  assert.ok(!("rejected" in fee) && fee.credibility.level === "low");
  assert.ok(!("rejected" in gmail) && gmail.credibility.level !== "low");
});

test("AI roles score higher than plain IT support", () => {
  const ai = evaluate(job({ title: "AI Engineer Intern" }), NOW);
  const it = evaluate(job({ title: "IT Support Intern", description: "Help desk, hardware inventory and printer setup. ".repeat(8) }), NOW);
  assert.ok(!("rejected" in ai) && !("rejected" in it) && ai.score > it.score);
});

test("AI terms match whole words only (no 'rag' in encouraged, 'ml' in html, 'prompt' in promptly)", () => {
  const web = evaluate(
    job({ title: "Web Developer Intern", description: "Build html pages. We encouraged leverage of average storage and reply promptly. ".repeat(6) }),
    NOW,
  );
  assert.ok(!("rejected" in web));
  assert.equal(web.aiScore, 0);
  const ai = evaluate(job({ title: "Machine Learning Intern", description: "Build RAG pipelines and LLM evals with PyTorch. ".repeat(6) }), NOW);
  assert.ok(!("rejected" in ai) && ai.aiScore >= 6);
});

test("'learn on the job' is not an internship; 'on-the-job training' is", () => {
  assert.match(track(job({ title: "Junior React Developer, Learn on the Job" })), /not an internship/);
  assert.equal(track(job({ title: "Software On-the-Job Training (OJT)" })), "summer-manila");
});

test("data entry is not tech; IT help desk is kept but ranked below development", () => {
  assert.match(track(job({ title: "2027 Internship - Data Entry" })), /not a tech role/);
  const desk = evaluate(job({ title: "IT Service Desk Intern" }), NOW);
  const dev = evaluate(job({ title: "Software Developer Intern" }), NOW);
  assert.ok(!("rejected" in desk) && !("rejected" in dev));
  assert.ok(desk.flags?.itSupport && desk.score < dev.score);
});

test("'(Remote)' in the title makes it remote; 'Remote - US' and US work authorization are rejected", () => {
  assert.equal(track(job({ title: "Intern Developer (Remote)", location: "Taguig" })), "remote-now");
  assert.match(track(job({ remote: true, sourceTrust: "official", location: "Remote - US" })), /rejected/);
  assert.match(track(job({ remote: true, location: "Remote", description: LONG + " Candidates must be authorized to work in the United States." })), /work authorization/);
});

test("OJT fit reads hours and weeks", async () => {
  const { ojtFit } = await import("../src/lib/filter.ts");
  assert.equal(ojtFit("a 486 hours internship").fit, "yes");
  assert.equal(ojtFit("a 3-week leadership camp").fit, "no");
  assert.equal(ojtFit("10-week Summer Analyst Program").fit, "yes");
  assert.equal(ojtFit("great culture").fit, "unknown");
});

test("companies known to pay interns count as paid when the posting is silent", () => {
  const r = evaluate(job({ companyInfo: { paysInterns: true, description: "x".repeat(300) } }), NOW);
  assert.ok(!("rejected" in r) && r.paid === true);
});

test("AI words only in the description (boilerplate) can't make a role 'strongly AI'", () => {
  const r = evaluate(job({ title: "Technology - Cyber Security, Summer Analyst (Internship)", description: LONG + " Tools: GenAI, Generative AI, AI agents, prompt engineering, LLM. " }), NOW);
  assert.ok(!("rejected" in r) && r.aiScore < 6);
});
