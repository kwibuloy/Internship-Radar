import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCard, mergeImports } from "../src/lib/sources/imported.ts";

const NOW = new Date("2026-12-01T00:00:00Z");

test("Prosple card with a '|' in the title keeps the full title and finds the location", () => {
  const title = "Intern (Technical Internship) | Software, Analytics & AI for Property Management Operations";
  const job = parseCard(
    {
      url: "https://ph.prosple.com/graduate-employers/realpage-philippines/jobs-internships/intern-technical",
      title,
      company: "RealPage Philippines",
      text: `RealPage Philippines | ${title} | Hybrid | Manila, Pasig | HIRING STUDENTS FROM | IT & Computer Science`,
    },
    NOW,
  );
  assert.ok(job);
  assert.equal(job.title, title);
  assert.equal(job.location, "Manila, Pasig");
  assert.equal(job.hybrid, true);
  assert.equal(job.source, "Prosple (browser import)");
});

test("closing date, pay and remote flag are read from card text", () => {
  const job = parseCard(
    {
      url: "https://ph.prosple.com/graduate-employers/ai-cines/jobs-internships/software-engineer-intern",
      text: "AI Cines | Software Engineer ( Intern, Jr, Grads ) (Start ASAP) | Closing in 4 days | Remote | Philippines | USD 400-800 / Month | START DATE | ASAP",
    },
    NOW,
  );
  assert.ok(job);
  assert.equal(job.company, "AI Cines");
  assert.equal(job.remote, true);
  assert.equal(job.salary, "USD 400-800 / Month");
  assert.equal(job.deadline?.slice(0, 10), "2026-12-05");
  assert.deepEqual(job.locationRestrictions, ["Philippines"]);
});

test("imports expire after their deadline or 45 days unseen", () => {
  const fresh = parseCard({ url: "https://ph.jobstreet.com/job/1", title: "IT Intern", company: "A", text: "IT Intern | A | Makati" }, NOW)!;
  const kept = mergeImports(
    [
      { ...fresh, id: "old", importedAt: "2026-09-01T00:00:00Z" },
      { ...fresh, id: "expired", deadline: "2026-11-30T00:00:00Z", importedAt: "2026-11-30T00:00:00Z" },
    ],
    [fresh],
    NOW,
  );
  assert.deepEqual(kept.map((j) => j.id), [fresh.id]);
});

test("structured Prosple cards keep pay, deadline, remote eligibility and the apply link", () => {
  const job = parseCard({
    url: "https://ph.prosple.com/graduate-employers/acme/jobs-internships/ai-intern",
    text: "AI Intern",
    structured: true,
    title: "AI Intern",
    company: "Acme PH",
    location: "Remote",
    remote: true,
    deadline: "2027-01-07T15:59:59.000Z",
    salary: "PHP 3409-8522",
    applyUrl: "https://acme.example/apply",
    remoteCountries: ["Philippines", "United States"],
  });
  assert.ok(job);
  assert.equal(job.remote, true);
  assert.equal(job.salary, "PHP 3409-8522");
  assert.deepEqual(job.locationRestrictions, ["Philippines", "United States"]);
  assert.match(job.description, /acme\.example\/apply/);
});
