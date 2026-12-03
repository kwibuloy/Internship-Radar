import { test } from "node:test";
import assert from "node:assert/strict";
import { parseStatuses, setStatus, appliedThisWeek, streakWeeks, badges, weekStart } from "../src/lib/progress.ts";

const MON = new Date("2026-11-30T10:00:00"); // a Monday

test("old string statuses are still read", () => {
  const s = parseStatuses(JSON.stringify({ a: "saved", b: "applied" }));
  assert.equal(s.a.s, "saved");
  assert.equal(s.b.s, "applied");
});

test("setting the same status twice toggles it off; moving along the pipeline keeps the applied date", () => {
  let s = setStatus({}, "a", "applied", MON);
  const appliedAt = s.a.appliedAt;
  s = setStatus(s, "a", "interview", new Date("2026-12-02T10:00:00"));
  assert.equal(s.a.s, "interview");
  assert.equal(s.a.appliedAt, appliedAt);
  s = setStatus(s, "a", "interview", MON);
  assert.equal(s.a, undefined);
});

test("weekly count and streak", () => {
  let s = setStatus({}, "a", "applied", new Date("2026-11-17T09:00:00"));
  s = setStatus(s, "b", "applied", new Date("2026-11-24T09:00:00"));
  s = setStatus(s, "c", "applied", new Date("2026-12-01T09:00:00"));
  const now = new Date("2026-12-03T09:00:00");
  assert.equal(appliedThisWeek(s, now), 1);
  assert.equal(streakWeeks(s, now), 3);
  // A missed week breaks the streak.
  assert.equal(streakWeeks(s, new Date("2026-12-17T09:00:00")), 0);
  assert.equal(new Date(weekStart(now)).getDay(), 1);
});

test("badges unlock with progress", () => {
  let s = setStatus({}, "a", "saved", MON);
  assert.deepEqual(badges(s).filter((b) => b.earned).map((b) => b.id), ["first-save"]);
  s = setStatus(s, "a", "offer", MON);
  assert.ok(badges(s).find((b) => b.id === "offer")?.earned);
});
