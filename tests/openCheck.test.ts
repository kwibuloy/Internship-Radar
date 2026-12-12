import { test } from "node:test";
import assert from "node:assert/strict";
import { boardVerdict, closedReason, closedTitle, nextToCheck, pageVerdict } from "../src/lib/openCheck.ts";
import type { RawJob } from "../src/lib/types.ts";

const NOW = new Date("2026-12-12T00:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86400000).toISOString();
const job = (over: Partial<RawJob> & { importedAt?: string }) => ({
  id: "a", source: "x", sourceTrust: "board" as const, title: "Virtual Assistant", company: "Acme", location: "Remote", remote: true,
  url: "https://www.onlinejobs.ph/jobseekers/job/virtual-assistant-1", description: "", score: 50, ...over,
});

test("a page answer is read as open, closed or unknown", () => {
  const page = (top: string, rest = "") => `<p>${top}</p><h3>JOB OVERVIEW</h3><p>${rest}</p>`;
  assert.equal(pageVerdict(410, "Job No Longer Posted"), "closed");
  assert.equal(pageVerdict(200, page("Please <a>login</a> or <a>register</a> as jobseeker to apply for this job.")), "open");
  assert.equal(pageVerdict(200, page("Please login or register as jobseeker to apply", "our old CRM is no longer available")), "open");
  assert.equal(pageVerdict(200, page("This job is no longer accepting applications")), "closed");
  assert.equal(pageVerdict(200, '{"state":"published"}'), "open");
  assert.equal(pageVerdict(200, '{"state":"archived"}'), "closed");
  // Being blocked says nothing about the job.
  assert.equal(pageVerdict(403, "Just a moment..."), "unknown");
  assert.equal(pageVerdict(200, "Just a moment..."), "unknown");
});

test("employers who close a post by renaming it are caught", () => {
  for (const t of ["CLOSED - Virtual Assistant", "[FILLED] Executive Assistant", "Bookkeeper (Closed)", "Data Entry - FILLED"]) assert.ok(closedTitle(t), t);
  for (const t of ["Closed Captions Editor", "Assistant for closed deals", "Closing Coordinator"]) assert.ok(!closedTitle(t), t);
});

test("a job missing from the employer's own page is closed, but an empty answer proves nothing", () => {
  assert.equal(boardVerdict("Executive Assistant &amp; HR", ["Executive Assistant & HR"]), "open");
  assert.equal(boardVerdict("Bookkeeper", ["Executive Assistant"]), "closed");
  assert.equal(boardVerdict("Bookkeeper", []), "unknown");
  assert.equal(boardVerdict("Bookkeeper", undefined), "unknown");
});

test("closed and unconfirmable posts are left out", () => {
  const him = "https://himalayas.app/companies/acme/jobs/va";
  assert.ok(closedReason(job({}), { a: { at: daysAgo(1), open: false } }, NOW));
  assert.equal(closedReason(job({ postedAt: daysAgo(40) }), {}, NOW), null);
  assert.equal(closedReason(job({ url: him, postedAt: daysAgo(5) }), {}, NOW), null);
  assert.ok(closedReason(job({ url: him, postedAt: daysAgo(35) }), {}, NOW));
  assert.equal(closedReason(job({ url: him, postedAt: daysAgo(35) }), { a: { at: daysAgo(1), open: true } }, NOW), null);
  assert.ok(closedReason(job({ url: him, postedAt: daysAgo(40) }), { a: { at: daysAgo(20), open: true } }, NOW));
  assert.ok(closedReason(job({ url: "https://ph.jobstreet.com/job/1", importedAt: daysAgo(15) }), {}, NOW));
});

test("never-checked posts come first, best score first", () => {
  const jobs = [job({ id: "old" }), { ...job({ id: "low" }), score: 10 }, { ...job({ id: "high" }), score: 90 }, job({ id: "him", url: "https://himalayas.app/companies/a/jobs/b" })];
  assert.deepEqual(nextToCheck(jobs, { old: { at: daysAgo(1), open: true } }, 3).map((j) => j.id), ["high", "low", "old"]);
});
