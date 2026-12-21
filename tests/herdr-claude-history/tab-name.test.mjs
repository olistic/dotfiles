import assert from "node:assert/strict";
import { test } from "node:test";
import { tabNameFor } from "../../.config/herdr-app/mods/claude-history/tab-name.js";

const RENAMED = { name: "agenda", nameSource: "user" };
const UNNAMED_TAB = { name: "3", named: false };

test("names an unnamed tab after a /rename", () => {
  assert.equal(tabNameFor(RENAMED, UNNAMED_TAB, true), "agenda");
});

test("ignores Claude's automatic titles", () => {
  assert.equal(tabNameFor({ name: "Fix the build", nameSource: "ai" }, UNNAMED_TAB, false), null);
});

test("ignores a session that has no record", () => {
  assert.equal(tabNameFor(null, UNNAMED_TAB, false), null);
});

test("leaves a tab that already has the name", () => {
  assert.equal(tabNameFor(RENAMED, { name: "agenda", named: true }, false), null);
});

test("keeps a hand-given tab name when Herdr starts", () => {
  assert.equal(tabNameFor(RENAMED, { name: "mine", named: true }, true), null);
});

test("replaces a tab name when the session is renamed while watched", () => {
  assert.equal(tabNameFor(RENAMED, { name: "old", named: true }, false), "agenda");
});
