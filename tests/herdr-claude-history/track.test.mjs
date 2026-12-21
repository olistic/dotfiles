import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeInterrupted, track } from "../../.config/herdr-app/mods/claude-history/track.js";

const CORE = 1_000_000;
const AGENDA = { id: "a", pane: "p1", tab: "t1", space: "s1", folder: "/work" };
const NOTES = { id: "n", pane: "p2", tab: "t2", space: "s1", folder: "/work" };
const never = () => false;
const always = () => true;

test("starts a snapshot from what runs", () => {
  assert.deepEqual(track(null, [AGENDA], CORE, never), {
    snapshot: { coreStartedAt: CORE, sessions: [AGENDA] },
    interrupted: [],
  });
});

test("forgets a session the person ended", () => {
  const previous = { coreStartedAt: CORE, sessions: [AGENDA, NOTES] };
  assert.deepEqual(track(previous, [AGENDA], CORE, always).snapshot.sessions, [AGENDA]);
});

test("keeps a session whose terminal is going down with the core", () => {
  const previous = { coreStartedAt: CORE, sessions: [AGENDA] };
  assert.deepEqual(track(previous, [], CORE, never), { snapshot: previous, interrupted: [] });
});

test("reports the sessions a core restart closed", () => {
  const previous = { coreStartedAt: CORE, sessions: [AGENDA, NOTES] };
  const later = CORE + 3_600_000;
  assert.deepEqual(track(previous, [NOTES], later, always), {
    snapshot: { coreStartedAt: later, sessions: [NOTES] },
    interrupted: [AGENDA],
  });
});

test("reads a start time that wobbles as the same core", () => {
  const previous = { coreStartedAt: CORE, sessions: [AGENDA] };
  const { snapshot, interrupted } = track(previous, [AGENDA], CORE + 2_000, never);
  assert.deepEqual(interrupted, []);
  assert.equal(snapshot.coreStartedAt, CORE);
});

test("merges interrupted sessions once each", () => {
  assert.deepEqual(mergeInterrupted([AGENDA], [AGENDA, NOTES]), [AGENDA, NOTES]);
});
