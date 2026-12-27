import { test } from "node:test";
import assert from "node:assert/strict";
import { dropReposts, evaluateVa, payRange, payUsdHour, vaKind, vaLevel, vaShift, isVaRole } from "../src/lib/va.ts";
import { parseOnlineJobsPage } from "../src/lib/sources/vaSources.ts";
import type { RawJob } from "../src/lib/types.ts";

const NOW = new Date("2026-12-10T00:00:00Z");
const DESC = "We are a US agency hiring Filipino virtual assistants. You will manage inboxes, calendars and client follow-ups. ".repeat(3);

function job(over: Partial<RawJob>): RawJob {
  return {
    id: "va-1",
    source: "Test board",
    sourceTrust: "board",
    title: "General Virtual Assistant",
    company: "Acme Agency",
    location: "Remote",
    remote: true,
    url: "https://example.com/va",
    postedAt: "2026-12-08T00:00:00Z",
    description: DESC,
    salary: "$5/hour",
    locationRestrictions: ["Philippines"],
    ...over,
  };
}
const verdict = (j: RawJob) => {
  const r = evaluateVa(j, NOW);
  return "rejected" in r ? `rejected: ${r.rejected}` : r.track;
};

test("pay text is normalized to US$/hour", () => {
  assert.equal(payUsdHour("$4 - $6/hour"), 5);
  assert.equal(payUsdHour("$800 / month"), 5);
  assert.equal(payUsdHour("6.00"), 6);
  assert.equal(payUsdHour("PHP 29,000 per month"), 3.13);
  assert.equal(payUsdHour("800-1000"), 5.63);
  assert.equal(payUsdHour("negotiable"), undefined);
});

test("VA titles are recognised; teaching or store assistants are not", () => {
  assert.ok(isVaRole(job({})));
  assert.ok(isVaRole(job({ title: "GoHighLevel Specialist - VA" })));
  assert.ok(!isVaRole(job({ title: "Assistant Professor of Biology" })));
  assert.ok(!isVaRole(job({ title: "Java Developer" })));
});

test("tech VA is separated from admin and marketing", () => {
  assert.equal(vaKind("ai automation virtual assistant", ""), "tech");
  assert.equal(vaKind("social media virtual assistant", ""), "marketing");
  assert.equal(vaKind("executive assistant", "inbox calendar travel"), "admin");
  assert.equal(vaKind("virtual assistant", " zapier crm automation airtable notion "), "tech");
});

test("remote only, open to the Philippines, paid only", () => {
  assert.equal(verdict(job({})), "va");
  assert.match(verdict(job({ remote: false, location: "Makati, Philippines", title: "Executive Assistant (Onsite)" })), /not fully remote/);
  assert.match(verdict(job({ locationRestrictions: ["United States"] })), /not open to the Philippines/);
  assert.match(verdict(job({ description: DESC + " This is an unpaid volunteer role." })), /unpaid/);
});

test("VA task scams are flagged as risky", () => {
  const r = evaluateVa(job({ description: DESC + " Earn daily with task-based earning: recharge your account to unlock prepaid tasks." }), NOW);
  assert.ok(!("rejected" in r) && r.credibility.level === "low");
});

test("better pay ranks higher", () => {
  const low = evaluateVa(job({ salary: "$2/hour" }), NOW);
  const high = evaluateVa(job({ salary: "$9/hour" }), NOW);
  assert.ok(!("rejected" in low) && !("rejected" in high) && high.score > low.score);
});

test("admin titles stay admin even when the description mentions web, data or content", () => {
  assert.equal(vaKind("🌴 bookkeeper", "keep our data clean, update web content, brand reports"), "admin");
  assert.equal(vaKind("sr. executive & personal assistant to the ceo", "tech startup, systems, data"), "admin");
  assert.equal(vaKind("virtual assistant", "update the website and data"), "admin");
});

test("any remote assistant role counts, and every OnlineJobs.ph listing is VA work", () => {
  assert.ok(isVaRole(job({ title: "Experienced Real Estate Assistant" })));
  assert.ok(isVaRole(job({ title: "Remote Operations Coordinator", url: "https://www.onlinejobs.ph/jobseekers/job/remote-ops-123" })));
  assert.ok(!isVaRole(job({ title: "Remote Operations Coordinator" })));
  assert.ok(!isVaRole(job({ title: "Assistant Store Manager", url: "https://www.onlinejobs.ph/jobseekers/job/x-1" })));
});

test("pay parser handles the formats real posts use", () => {
  assert.equal(payUsdHour("P30,000/monthly"), 3.23);
  assert.equal(payUsdHour("30-40k per month"), 3.77);
  assert.equal(payUsdHour("12,000 per month"), 1.29);
  assert.equal(payUsdHour("$120 USD/week ($3 USD/hour)"), 3);
  assert.equal(payUsdHour("$1000 per month: 15 assets per work day"), 6.25);
  assert.equal(payUsdHour("600AUD a month to start"), 2.44);
  assert.equal(payUsdHour("ZAR 20000–25000 / monthly"), 7.73);
  assert.equal(payUsdHour("40, 000"), 4.31);
  assert.equal(payUsdHour("$1000-12000 USD"), 6.25);
  assert.equal(payUsdHour("Php 160,000- 220,000 monthly"), 20.47);
});

test("pay parser handles plus signs, colons, trailing currency and bare dollar amounts", () => {
  assert.equal(payUsdHour("$7–$12+/hour DOE"), 9.5);
  assert.equal(payUsdHour("$6.50+ per hour"), 6.5);
  assert.equal(payUsdHour("$6.00USD/per hour"), 6);
  assert.equal(payUsdHour("Php: 210.00 - 220.00 / Hour"), 3.71);
  assert.equal(payUsdHour("$2-4$ an hour"), 3);
  assert.equal(payUsdHour("55,000php/month"), 5.93);
  assert.equal(payUsdHour("$8"), 8);
  assert.equal(payUsdHour("£80 per day"), 12.7);
});

test("an OnlineJobs.ph search page is read into listings", () => {
  const html = `<a href="/jobseekers/job/ecom-va-1779079"><div class="jobpost-cat-box latest-job-post">
    <h4 class="fs-16">E-commerce VA &amp; Listings <span class="badge part-time">Part Time</span></h4>
    <p data-temp="2026-12-12 14:51:10" data-temp-2="2026-12-12 06:51:10"><em>Posted on</em></p>
    <dl><dd class="col">$5 / hour</dd></dl>
    <div class="desc fs-14">We run Shopify stores.<br />Join us&#8230; <a href="/jobseekers/job/ecom-va-1779079">See More</a></div>
    <div class="job-tag"><a class='badge'>Shopify</a></div></div></a>`;
  const [c, ...rest] = parseOnlineJobsPage(html);
  assert.equal(rest.length, 0);
  assert.equal(c.url, "https://www.onlinejobs.ph/jobseekers/job/ecom-va-1779079");
  assert.equal(c.title, "E-commerce VA & Listings");
  assert.equal(c.employment, "Part Time");
  assert.equal(c.salary, "$5 / hour");
  assert.equal(c.postedAt, "2026-12-12T06:51:10.000Z");
  assert.equal(c.description, "We run Shopify stores. Join us");
  assert.deepEqual(c.tags, ["Shopify"]);
  assert.deepEqual(parseOnlineJobsPage("<p>Just a moment...</p>"), []);
});

test("pay ranges keep both ends", () => {
  assert.deepEqual(payRange("USD 8-15 per hour"), { usd: 11.5, lo: 8, hi: 15 });
  assert.deepEqual(payRange("$500 / month"), { usd: 3.13, lo: 3.13, hi: 3.13 });
  assert.equal(payRange("$1,000-12,000 per month")?.usd, 6.25); // too wide: the low end is the honest figure
  assert.equal(payRange(undefined), undefined);
});

test("beginner and senior posts are told apart", () => {
  assert.equal(vaLevel("Virtual Assistant", "No experience needed, we will train you."), "beginner");
  assert.equal(vaLevel("Data Entry Assistant", "Fast typing and a stable internet connection."), "beginner");
  assert.equal(vaLevel("Senior Executive Assistant", "Training provided."), "senior");
  assert.equal(vaLevel("Experienced Executive Assistant", "Help our team."), "senior");
  assert.equal(vaLevel("Executive Assistant", "At least 5 years of executive assistant experience."), "senior");
  assert.equal(vaLevel("Admin Assistant", "2 years experience in admin work."), "any");
});

test("shift is read from the time zone the post names", () => {
  assert.equal(vaShift("Work 8am-5pm Manila time"), "day");
  assert.equal(vaShift("Must work US business hours (EST)"), "night");
  assert.equal(vaShift("Night shift, 9pm to 6am"), "night");
  assert.equal(vaShift("Flexible hours, any time zone"), "flexible");
  assert.equal(vaShift("Great team and good pay"), undefined);
});

test("reposts of the same job show once, the newest copy", () => {
  const a = { title: "Executive Assistant", description: "Help our CEO with email.", postedAt: "2026-12-01" };
  const b = { title: "Executive  assistant!", description: "Help our CEO with email.", postedAt: "2026-12-05" };
  const c = { title: "Executive Assistant", description: "Different company, different job.", postedAt: "2026-12-02" };
  assert.deepEqual(dropReposts([a, b, c]), [b, c]);
});
