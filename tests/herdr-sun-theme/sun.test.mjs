import assert from "node:assert/strict";
import { test } from "node:test";
import { coordinates, isSunUp } from "../../.config/herdr-app/mods/sun-theme/sun.js";

const TABLE = [
  "# comment",
  "AR\t-3436-05827\tAmerica/Argentina/Buenos_Aires\tBuenos Aires (BA, CF)",
  "AU\t-3352+15113\tAustralia/Sydney\tNew South Wales (most areas)",
  "GB\t+513030-0000731\tEurope/London",
].join("\n");
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.001, `${actual} is not ${expected}`);

test("reads degrees and minutes", () => {
  const { latitude, longitude } = coordinates(TABLE, "Australia/Sydney");
  near(latitude, -33.8667);
  near(longitude, 151.2167);
});

test("reads seconds", () => {
  const { latitude, longitude } = coordinates(TABLE, "Europe/London");
  near(latitude, 51.5083);
  near(longitude, -0.1253);
});

test("finds an old alias by its city", () => {
  near(coordinates(TABLE, "America/Buenos_Aires").latitude, -34.6);
});

test("returns null for an unknown zone", () => {
  assert.equal(coordinates(TABLE, "Etc/UTC"), null);
});

const LONDON = { latitude: 51.5083, longitude: -0.1253 };
const SYDNEY = { latitude: -33.8667, longitude: 151.2167 };
const SVALBARD = { latitude: 78, longitude: 16 };

// Five minutes either side of the published times.
for (const [name, place, time, expected] of [
  ["London before sunrise", LONDON, "2026-06-21T03:38Z", false],
  ["London after sunrise", LONDON, "2026-06-21T03:48Z", true],
  ["London before sunset", LONDON, "2026-06-21T20:16Z", true],
  ["London after sunset", LONDON, "2026-06-21T20:26Z", false],
  ["Sydney before sunset", SYDNEY, "2026-12-21T09:00Z", true],
  ["Sydney after sunset", SYDNEY, "2026-12-21T09:10Z", false],
  ["Svalbard midsummer midnight", SVALBARD, "2026-06-21T23:00Z", true],
  ["Svalbard midwinter noon", SVALBARD, "2026-12-21T11:00Z", false],
]) test(name, () => assert.equal(isSunUp(new Date(time), place), expected));
