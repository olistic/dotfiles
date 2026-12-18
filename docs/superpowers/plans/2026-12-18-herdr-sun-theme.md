# Herdr Sun Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Herdr App mod that shows the light theme while the sun is up and the dark theme otherwise, while the Mac stays in dark mode.

**Architecture:** Two modules of pure functions (sun position, settings text) that Node can test, and a thin `main.js` that does the reads, the timer and the write. The mod sits in Reading's empty 8px bottom strip. A git `clean` filter hides its writes to the symlinked `settings.json`.

**Tech Stack:** Herdr mod API (plain ES modules, no build step), `node --test`, git attributes.

**Spec:** `docs/superpowers/specs/2026-12-18-herdr-sun-theme-design.md`

## Global Constraints

- Work in `.worktrees/herdr-sun-theme`, branch `feat/herdr-sun-theme`. Never push to master.
- The repo is public: no coordinates or zone of the user in code, tests or commits.
- No dependencies. No `setTimeout`, `setInterval` or top-level `await` in mod code: Herdr doesn't support them.
- Only `main.js` imports `herdr` or `gpui-kit`, since Node can't resolve them.
- No abbreviated variable names; JSDoc on exports; comments only for a why.
- Every commit ends with the session's attribution lines.

## Review Focus

- Zone named by an old alias (`America/Buenos_Aires`): uses the entry with the same city (Task 1).
- Coordinates with seconds, and southern or western signs: parsed correctly (Task 1).
- Malformed `settings.json`: never overwritten (Task 3).
- `settings.json` without an `appearance` key: the key is added and the rest kept (Task 3).
- A mode picked by hand: left alone until the next crossing (Task 3, `main.js` review and the check on the Mac).

---

### Task 1: Sun position

**Files:**
- Create: `.config/herdr-app/mods/sun-theme/sun.js`
- Test: `tests/herdr-sun-theme/sun.test.mjs`
- Modify: `.github/workflows/lint.yml`

**Interfaces:**
- Produces: `coordinates(zoneTable: string, zone: string): { latitude: number, longitude: number } | null` and `isSunUp(date: Date, { latitude, longitude }): boolean`

- [ ] **Step 1: Write the failing tests**

```js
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
```

- [ ] **Step 2: Run `node --test "tests/**/*.test.mjs"`.** Expected: FAIL, module not found.

- [ ] **Step 3: Implement `sun.js`**

`coordinates`: rows are tab-separated (country, coordinates, zone, comment); skip `#` lines. Match the whole zone first, then the last `/` segment. Coordinates are `±DDMM±DDDMM` or `±DDMMSS±DDDMMSS`; the sign covers the minutes and seconds too.

`isSunUp`: elevation above -0.833°, from the Astronomical Almanac's low-precision formula. All angles in degrees, `days` counted from 2000-01-01T12:00Z:

```
meanAnomaly       = 357.529 + 0.98560028 * days
meanLongitude     = 280.459 + 0.98564736 * days
eclipticLongitude = meanLongitude + 1.915 * sin(meanAnomaly) + 0.020 * sin(2 * meanAnomaly)
obliquity         = 23.439
rightAscension    = atan2(cos(obliquity) * sin(eclipticLongitude), cos(eclipticLongitude))
declination       = asin(sin(obliquity) * sin(eclipticLongitude))
hourAngle         = 280.46062 + 360.98564737 * days + longitude - rightAscension
sin(elevation)    = sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle)
```

- [ ] **Step 4: Run the tests again.** Expected: 12 pass, 0 fail.

- [ ] **Step 5: Run them in CI.** After "Validate JSON" in `lint.yml`, add a step named `Test Herdr mods` that runs the same command.

- [ ] **Step 6: Commit** as `feat(herdr): add sun position for the sun-theme mod`.

### Task 2: Git filter

**Files:**
- Create: `.gitattributes`
- Modify: `.gitconfig` (new section between `[fetch]` and `[gpg]`)

**Interfaces:**
- Produces: a filter that records `"appearance": "dark"`, with or without spaces after it, as `"appearance": "light"`.

- [ ] **Step 1: Add the attribute**

```
.config/herdr-app/settings.json filter=herdr-appearance
```

- [ ] **Step 2: Add the filter to `.gitconfig`**

```
[filter "herdr-appearance"]

	# The sun-theme mod flips this value twice a day, which is not a change to commit
	clean = "sed 's/\"appearance\": \"dark\" */\"appearance\": \"light\"/'"
```

- [ ] **Step 3: Verify in a throwaway clone.** Commit first (Step 4), then clone the worktree into the scratchpad and, in the clone, set `filter.herdr-appearance.clean` to the output of `git config -f .gitconfig filter.herdr-appearance.clean`. Wait over a second, then replace `"light"` with `"dark" ` (one trailing space) in `settings.json`. Expected: `git status --short` prints nothing. Change `"zoom": 1` to `"zoom": 2`. Expected: `git diff` shows only the zoom line.

- [ ] **Step 4: Commit** as `feat(git): ignore Herdr appearance switches`.

### Task 3: The mod

**Files:**
- Create: `.config/herdr-app/mods/sun-theme/settings.js`, `main.js` and `mod.json` in the same folder
- Test: `tests/herdr-sun-theme/settings.test.mjs`
- Modify: `.config/herdr-app/layouts/reading.json` (`work-bottom`), `bootstrap.sh` (`DIR_SYMLINKS`), `.github/workflows/lint.yml` ("Validate JSON"), `AGENTS.md`

**Interfaces:**
- Consumes: `coordinates` and `isSunUp` from Task 1.
- Produces: `withAppearance(text: string, appearance: "light" | "dark"): string | null`, the new file text, or null when it already has that appearance.

- [ ] **Step 1: Write the failing tests**

```js
const LIGHT = '{\n  "zoom": 1,\n  "appearance": "light"\n}\n';
const DARK = '{\n  "zoom": 1,\n  "appearance": "dark" \n}\n';

test("switches to dark at the same length, so git sees no change", () => {
  assert.equal(withAppearance(LIGHT, "dark"), DARK);
  assert.equal(DARK.length, LIGHT.length);
});
test("switches back to light", () => assert.equal(withAppearance(DARK, "light"), LIGHT));
test("returns null when nothing changes", () => assert.equal(withAppearance(DARK, "dark"), null));
test("adds a missing appearance", () => {
  assert.deepEqual(JSON.parse(withAppearance('{"zoom": 2}', "dark")), { zoom: 2, appearance: "dark" });
});
test("throws on malformed settings", () => assert.throws(() => withAppearance("{", "dark")));
```

- [ ] **Step 2: Run `node --test "tests/**/*.test.mjs"`.** Expected: the new file fails, module not found.

- [ ] **Step 3: Implement `settings.js`.** Serialize as Herdr does, `JSON.stringify(value, null, 2) + "\n"`, then add the space after `"dark"`. Comment why the space is there.

- [ ] **Step 4: Run the tests again.** Expected: 17 pass, 0 fail.

- [ ] **Step 5: Write `mod.json`** (`{ "place": "none" }`) **and `main.js`**, a default-exported `SunTheme extends View`:
  - `init(_props, cx)`: `this.sunUp = null`; return if `checking()`, because Herdr's check would really write the file. Run `check` now and with `cx.timer.every(60000, …)`.
  - `check(cx)`: inside `cx.spawn`, with errors caught and logged through `console.log` with a `sun-theme:` prefix:
    1. Zone: `exec("readlink", ["/etc/localtime"])`, the part of stdout after `zoneinfo/`, trimmed.
    2. Place: `coordinates(await readTextFile("/usr/share/zoneinfo/zone.tab"), zone)`; throw if null.
    3. Return if `isSunUp(new Date(), place)` equals `this.sunUp`. This is what keeps a mode picked by hand.
    4. Read `${appHome()}/settings.json`, call `withAppearance`, and if not null `writeTextFile(path, next, text)`.
    5. Set `this.sunUp` last, so a failed write is retried a minute later.
  - `render()`: an empty `div()`.

- [ ] **Step 6: Place it.** In `reading.json`, `work-bottom` keeps its `id` and `size`, its `type` becomes `"block"`, and `"children": []` becomes `"content": { "mod": "sun-theme" }`, in the file's expanded formatting.

- [ ] **Step 7: Wire it.** Add the mod's folder to `DIR_SYMLINKS` in alphabetical position, `.config/herdr-app/mods/*/mod.json` to the `jq` list, and to `AGENTS.md`: a Key files line for the mod, and a Gotchas line on the filter (a mode change never shows in git, on purpose).

- [ ] **Step 8: Verify.** Run the tests, `zsh -n bootstrap.sh`, the workflow's `jq` command, and `node --check` on `main.js`. Expected: all exit 0. Then run `bootstrap.sh -f` with `HOME` set to an empty scratchpad folder. Expected: `.config/herdr-app/mods/sun-theme` is a link to the repo's folder.

- [ ] **Step 9: Commit** as `feat(herdr): switch the theme with the sun`.

### After the tasks: check on the Mac (user)

Herdr App isn't available in the dev container. With the branch checked out on the Mac:

1. Run `./bootstrap.sh -f` and restart Herdr. The theme matches the sun, and the bottom strip looks the same.
2. Pick the other mode in Settings > Look and wait two minutes. It stays.
3. Restart Herdr. It goes back to matching the sun, and `git status` is clean.
