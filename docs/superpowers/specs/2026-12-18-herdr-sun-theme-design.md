# Herdr sun theme mod

## Intent

Herdr App shows its light theme while the sun is up and its dark theme after sunset. The Mac itself stays in dark mode
all the time, so Herdr can't just follow the system.

## Goals

- Switch between the existing pair, `rose-pine-dawn` and `rose-pine`, with no action from the person.
- Work offline, with no location permission and no coordinates in this public repo.
- Keep the dotfiles checkout clean: a switch is not a change to commit.

Non-goals: reading the ambient light sensor, changing the Mac's appearance, a button or other UI, gradual transitions,
configurable offsets, layouts other than Reading.

It has failed if it fights a mode picked by hand, or leaves `settings.json` modified in `git status`.

## Constraints

- `appearance` in `settings.json` is the only thing that switches Herdr between light and dark. `app.theme` only changes
  which theme each half uses.
- `~/.config/herdr-app/settings.json` is a symlink into this repo. Herdr's `writeTextFile` writes through it.
- A mod only runs in a layout that contains it.

## Approaches

1. **Mod, location from the time zone (picked).** Offline and follows travel. Times are for the time zone's reference
   city, so they can be off by minutes, or more in a wide zone.
2. **Mod, exact coordinates in an untracked file.** More accurate, but needs setup per machine and is wrong when
   travelling.
3. **`launchd` script.** Works in every layout, but is a separate background job outside Herdr.

## Design

**Mod** (`.config/herdr-app/mods/sun-theme/`)

- `sun.js`: pure functions. One parses coordinates from `zone.tab`, one says whether the sun is up at a time and place.
  The sun is up when its elevation is above -0.833°, the standard sunrise and sunset definition. Testing elevation
  instead of calculating the two times also handles polar days and nights.
- `main.js`: reads the zone from the `/etc/localtime` link and its coordinates from `/usr/share/zoneinfo/zone.tab`.
  It checks once a minute, rereading the zone each time, and draws nothing.
- `mod.json`: `{ "place": "none" }`, so only a layout places it.

**When it writes.** On start, and when the sun crosses the horizon. Between those it leaves `appearance` alone, so a
mode picked by hand lasts until the next sunrise or sunset, or a restart of Herdr. It changes only that key, and skips
the write when the value is already right. If another writer changed the file meanwhile, it retries at the next check.

**Layout.** In `reading.json`, the empty 8px `work-bottom` strip becomes a block that holds the mod. It looks the same
and is always shown, which is what starts the mod.

**Git.** `.gitattributes` gives `settings.json` a `clean` filter, defined in `.gitconfig`, that records `appearance` as
`"light"` whatever the file says. A machine without the filter still works, and only sees the file as modified.

Git also calls a file modified when its size changes, whatever the filter says, so the mod writes `"dark"` followed by one
space to match the length of `"light"`. Two small limits remain: changing a Herdr setting at night drops that space, and
pulling a commit that edits `settings.json` at night resets it to light. Both last until the next switch or restart.

**Failures.** If the zone isn't in `zone.tab` (macOS may use an old alias), try the entry with the same city name. If
there is none, or a read fails, log it to the console and leave the theme alone.

**Wiring.** The mod's folder in `bootstrap.sh`, linked whole because Herdr rejects imports that resolve outside it, `mod.json` in the lint workflow's JSON check, an `AGENTS.md` entry.

## Testing

- `node --test` on `sun.js`, against published sunrise and sunset times in both hemispheres and a polar case. It also
  runs in the lint workflow. The test lives outside the mod folder, because saving a file there reloads the mod.
- The git filter: flip `appearance` in a checkout and confirm that `git status` is clean.
- On the Mac, by the user: the theme follows the sun and the bottom strip looks unchanged. The dev container can't run
  Herdr App for macOS.

## Left to the builder

The solar position formula, function names and log wording.
