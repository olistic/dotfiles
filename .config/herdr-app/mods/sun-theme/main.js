import { View, div } from "gpui-kit";
import { appHome, checking, exec, readTextFile, writeTextFile } from "herdr";
import { withAppearance } from "./settings.js";
import { coordinates, isSunUp } from "./sun.js";

const CHECK_MS = 60000;

async function currentPlace() {
  const { stdout } = await exec("readlink", ["/etc/localtime"]);
  const zone = stdout.trim().split("zoneinfo/")[1];
  const place = zone && coordinates(await readTextFile("/usr/share/zoneinfo/zone.tab"), zone);
  if (!place) throw new Error(`no coordinates for time zone "${zone}"`);
  return place;
}

async function setAppearance(appearance) {
  const path = `${appHome()}/settings.json`;
  const text = await readTextFile(path);
  const next = withAppearance(text, appearance);
  if (next) await writeTextFile(path, next, text);
}

/** Draws nothing: it only has to be in the layout to run. */
export default class SunTheme extends View {
  init(_props, cx) {
    this.sunUp = null;
    // Herdr's check runs init for real, and must not write the settings.
    if (checking()) return;
    this.check(cx);
    cx.timer.every(CHECK_MS, (cx) => this.check(cx));
  }

  check(cx) {
    cx.spawn(async () => {
      try {
        const sunUp = isSunUp(new Date(), await currentPlace());
        // Writing only when the sun crosses the horizon keeps a mode picked by hand until then.
        if (sunUp === this.sunUp) return;
        await setAppearance(sunUp ? "light" : "dark");
        this.sunUp = sunUp;
      } catch (err) {
        console.log(`sun-theme: ${err?.message ?? err}`);
      }
    });
  }

  render() {
    return div();
  }
}
