import assert from "node:assert/strict";
import { test } from "node:test";
import { withAppearance } from "../../.config/herdr-app/mods/sun-theme/settings.js";

const LIGHT = '{\n  "zoom": 1,\n  "appearance": "light"\n}\n';
const DARK = '{\n  "zoom": 1,\n  "appearance": "dark" \n}\n';

test("switches to dark at the same length, so git sees no change", () => {
  assert.equal(withAppearance(LIGHT, "dark"), DARK);
  assert.equal(DARK.length, LIGHT.length);
});

test("switches back to light", () => {
  assert.equal(withAppearance(DARK, "light"), LIGHT);
});

test("returns null when nothing changes", () => {
  assert.equal(withAppearance(DARK, "dark"), null);
});

test("restores the space that Herdr drops when it saves a setting", () => {
  assert.equal(withAppearance(DARK.replace('"dark" ', '"dark"'), "dark"), DARK);
});

test("adds a missing appearance", () => {
  assert.deepEqual(JSON.parse(withAppearance('{"zoom": 2}', "dark")), { zoom: 2, appearance: "dark" });
});

test("throws on malformed settings", () => {
  assert.throws(() => withAppearance("{", "dark"), SyntaxError);
});
