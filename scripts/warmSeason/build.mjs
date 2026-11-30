import { writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { download, readZipEntry } from "../geonames/zip.mjs";

const GEONAMES = "https://download.geonames.org/export/dump";
const METEOSTAT = "https://bulk.meteostat.net/v2";
const IANA_BACKWARD = "https://raw.githubusercontent.com/eggert/tz/main/backward";
const WARM_SHARE = 0.55;
const MIN_RANGE_C = 5;
const MAX_STATION_KM = 150;
const MIN_MONTHS = 10;
const MAX_CANDIDATES = 10;
const OUT = path.join(process.cwd(), "src", "utils", "warmSeason.json");

const log = (...args) => console.log("[warmSeason]", ...args);

const YEAR = 2025;
const DAY_MS = 86400000;
const dayOfYear = (month, day) =>
  Math.round((Date.UTC(YEAR, month - 1, day) - Date.UTC(YEAR, 0, 1)) / DAY_MS);
const monthDay = (doy) => {
  const d = new Date(Date.UTC(YEAR, 0, 1) + doy * DAY_MS);
  return `${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
};

const distanceKm = (a, b) => {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

const biggestCities = async () => {
  const zip = await download(`${GEONAMES}/cities15000.zip`);
  const text = readZipEntry(zip, "cities15000.txt").toString("utf8");
  const best = new Map();
  for (const line of text.split("\n")) {
    const r = line.split("\t");
    if (r.length < 15 || !r[7]?.startsWith("PPL")) continue;
    const city = {
      name: r[2],
      lat: Number(r[4]),
      lon: Number(r[5]),
      country: r[8],
      population: Number(r[14]) || 0,
    };
    const current = best.get(city.country);
    if (!current || city.population > current.population) best.set(city.country, city);
  }
  return best;
};

const zones = async () => {
  const map = {};
  const text = (await download(`${GEONAMES}/timeZones.txt`)).toString("utf8");
  for (const line of text.split("\n").slice(1)) {
    const [country, zone] = line.split("\t");
    if (country && zone) map[zone] = country;
  }
  const backward = (await download(IANA_BACKWARD)).toString("utf8");
  for (const line of backward.split("\n")) {
    const [kind, target, link] = line.split(/\s+/);
    if (kind === "Link" && map[target] && !map[link]) map[link] = map[target];
  }
  return map;
};

const stationsWithNormals = async () => {
  const raw = gunzipSync(await download(`${METEOSTAT}/stations/lite.json.gz`));
  return JSON.parse(raw.toString("utf8"))
    .filter((s) => s.inventory?.normals?.start && s.location)
    .map((s) => ({
      id: s.id,
      name: s.name?.en ?? s.id,
      lat: s.location.latitude,
      lon: s.location.longitude,
    }));
};

const monthlyMeans = async (stationId) => {
  let raw;
  try {
    raw = gunzipSync(await download(`${METEOSTAT}/normals/${stationId}.csv.gz`)).toString("utf8");
  } catch {
    return null;
  }
  const periods = new Map();
  for (const line of raw.split("\n")) {
    const [start, end, month, tmin, tmax] = line.split(",");
    if (!end || tmin === "" || tmax === "" || tmin === undefined) continue;
    const key = `${start}-${end}`;
    const months = periods.get(key) ?? {};
    months[Number(month)] = (Number(tmin) + Number(tmax)) / 2;
    periods.set(key, months);
  }
  const usable = [...periods.entries()]
    .filter(([, months]) => Object.keys(months).length >= MIN_MONTHS)
    .sort((a, b) => Number(b[0].split("-")[1]) - Number(a[0].split("-")[1]));
  if (!usable.length) return null;
  const [period, months] = usable[0];
  return { period, months: fillGaps(months), filled: 12 - Object.keys(months).length };
};

const fillGaps = (months) => {
  const out = { ...months };
  const known = (m) => months[((m - 1 + 12) % 12) + 1];
  for (let m = 1; m <= 12; m += 1) {
    if (out[m] !== undefined) continue;
    let before = m - 1;
    while (known(before) === undefined) before -= 1;
    let after = m + 1;
    while (known(after) === undefined) after += 1;
    const a = known(before);
    const b = known(after);
    out[m] = a + ((b - a) * (m - before)) / (after - before);
  }
  return out;
};

const dailyCurve = (months) => {
  const mids = Array.from({ length: 12 }, (_, i) => dayOfYear(i + 1, 15));
  const curve = [];
  for (let d = 0; d < 365; d += 1) {
    const i = mids.findLastIndex((m) => m <= d);
    const from = i === -1 ? mids[11] - 365 : mids[i];
    const to = i === -1 ? mids[0] : i === 11 ? mids[0] + 365 : mids[i + 1];
    const a = months[i === -1 ? 12 : i + 1];
    const b = months[i === -1 ? 1 : i === 11 ? 1 : i + 2];
    curve.push(a + ((b - a) * (d - from)) / (to - from));
  }
  return curve;
};

const warmWindow = (curve) => {
  const low = Math.min(...curve);
  const high = Math.max(...curve);
  if (high - low < MIN_RANGE_C) return { always: true };
  const level = low + WARM_SHARE * (high - low);
  const warm = curve.map((t) => t >= level);
  const coldDay = warm.indexOf(false);
  let best = null;
  let run = null;
  for (let k = 1; k <= 365; k += 1) {
    const d = (coldDay + k) % 365;
    if (warm[d]) {
      run = run ? { ...run, end: d, length: run.length + 1 } : { start: d, end: d, length: 1 };
      if (!best || run.length > best.length) best = run;
    } else {
      run = null;
    }
  }
  return { from: monthDay(best.start), to: monthDay(best.end) };
};

const main = async () => {
  log("скачиваю города, пояса и станции");
  const [cities, zoneMap, stations] = await Promise.all([
    biggestCities(),
    zones(),
    stationsWithNormals(),
  ]);
  log(`стран с городом: ${cities.size}, станций с нормами: ${stations.length}`);

  const countries = {};
  const missing = [];
  for (const [country, city] of [...cities.entries()].sort()) {
    const candidates = stations
      .map((s) => ({ ...s, km: distanceKm(city, s) }))
      .filter((s) => s.km <= MAX_STATION_KM)
      .sort((a, b) => a.km - b.km)
      .slice(0, MAX_CANDIDATES);
    let found = null;
    for (const station of candidates) {
      const normals = await monthlyMeans(station.id);
      if (normals) {
        found = { station, normals };
        break;
      }
    }
    if (!found) {
      missing.push(country);
      continue;
    }
    countries[country] = {
      ...warmWindow(dailyCurve(found.normals.months)),
      city: city.name,
      station: found.station.id,
      period: found.normals.period,
      ...(found.normals.filled ? { filledMonths: found.normals.filled } : {}),
    };
  }
  log(`таблица: ${Object.keys(countries).length} стран, без станции: ${missing.join(" ")}`);

  const data = {
    source:
      "GeoNames cities15000 и timeZones.txt; нормы Meteostat и его поставщиков данных (CC BY 4.0), ближайшая к самому населённому городу станция; ссылки поясов IANA backward",
    builtAt: new Date().toISOString().slice(0, 10),
    warmShare: WARM_SHARE,
    minRangeC: MIN_RANGE_C,
    countries,
    zones: Object.fromEntries(Object.entries(zoneMap).sort()),
  };
  await writeFile(OUT, `${JSON.stringify(data, null, 1)}\n`);
  log(`записано: ${OUT}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
