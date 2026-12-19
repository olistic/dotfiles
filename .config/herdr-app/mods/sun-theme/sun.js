// Standard sunrise and sunset: the sun's radius plus atmospheric refraction.
const HORIZON_DEGREES = -0.833;
const EPOCH = Date.UTC(2000, 0, 1, 12);
const DAY_MS = 86400000;
const RADIANS = Math.PI / 180;

function degrees(text) {
  const sign = text.startsWith("-") ? -1 : 1;
  const digits = text.slice(1);
  const degreeLength = digits.length % 2 === 0 ? 2 : 3;
  const minutes = Number(digits.slice(degreeLength, degreeLength + 2));
  const seconds = Number(digits.slice(degreeLength + 2));
  return sign * (Number(digits.slice(0, degreeLength)) + minutes / 60 + seconds / 3600);
}

/** Coordinates of a time zone's reference city, from the text of zone.tab; null when it isn't there. */
export function coordinates(zoneTable, zone) {
  const rows = zoneTable.split("\n").filter(line => line && !line.startsWith("#")).map(line => line.split("\t"));
  const city = name => name.split("/").at(-1);
  // macOS may use an old alias, such as America/Buenos_Aires, which zone.tab leaves out.
  const row = rows.find(([, , name]) => name === zone) ?? rows.find(([, , name]) => city(name) === city(zone));
  if (!row) return null;
  const [latitude, longitude] = row[1].match(/[+-]\d+/g);
  return { latitude: degrees(latitude), longitude: degrees(longitude) };
}

/** Whether the sun is above the horizon, by the Astronomical Almanac's low-precision formula. */
export function isSunUp(date, { latitude, longitude }) {
  const days = (date.getTime() - EPOCH) / DAY_MS;
  const meanAnomaly = (357.529 + 0.98560028 * days) * RADIANS;
  const meanLongitude = 280.459 + 0.98564736 * days;
  const eclipticLongitude = (meanLongitude + 1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) * RADIANS;
  const obliquity = 23.439 * RADIANS;
  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(eclipticLongitude), Math.cos(eclipticLongitude));
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude));
  const hourAngle = (280.46062 + 360.98564737 * days + longitude) * RADIANS - rightAscension;
  const sineOfElevation = Math.sin(latitude * RADIANS) * Math.sin(declination)
    + Math.cos(latitude * RADIANS) * Math.cos(declination) * Math.cos(hourAngle);
  return Math.asin(sineOfElevation) > HORIZON_DEGREES * RADIANS;
}
