import fs from "node:fs";
import path from "node:path";

const SEASONS = {
  winter: [12, 1, 2],
  spring: [3, 4, 5],
  summer: [6, 7, 8],
  autumn: [9, 10, 11],
};
const [season, ...dirs] = process.argv.slice(2);
if (!SEASONS[season] || !dirs.length) {
  console.error("usage: node scripts/dayNote/season-scan.mjs <winter|spring|summer|autumn> <data dir> [<data dir>...]");
  process.exit(1);
}
const MONTHS = new Set(SEASONS[season]);
const CODES = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99];
const POLLEN = { alder: 50, birch: 100, grass: 50, mugwort: 30, ragweed: 20 };
const DAY = Array.from({ length: 15 }, (_, i) => i + 7);
const MORNING = [4, 5, 6, 7, 8];

const wetKind = (c) => {
  if (!Number.isFinite(c) || c < 51) return null;
  if (c >= 95) return "thunder";
  if (c === 66 || c === 67) return "ice";
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snow";
  return "rain";
};
const finite = (a) => a.filter(Number.isFinite);
const max = (a) => Math.max(...finite(a));
const min = (a) => Math.min(...finite(a));
const at = (arr, hours) => hours.map((h) => arr[h]);

const days = [];
for (const dir of dirs) {
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json") && !f.endsWith(".air.json"))) {
    const city = file.replace(/\.json$/, "");
    const j = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
    const airFile = path.join(dir, `${city}.air.json`);
    const A = fs.existsSync(airFile) ? JSON.parse(fs.readFileSync(airFile, "utf8")).hourly : {};
    const H = j.hourly;
    j.daily.time.forEach((date, i) => {
      const month = Number(date.slice(5, 7));
      if (!MONTHS.has(month)) return;
      const sl = (src, k) => (src[k] ? src[k].slice(i * 24, i * 24 + 24) : Array(24).fill(NaN));
      days.push({
        city,
        date,
        month,
        temp: sl(H, "temperature_2m"),
        feels: sl(H, "apparent_temperature"),
        wind: sl(H, "wind_speed_10m"),
        gust: sl(H, "wind_gusts_10m"),
        code: sl(H, "weather_code"),
        isDay: sl(H, "is_day"),
        vis: sl(H, "visibility"),
        uv: sl(H, "uv_index"),
        aqi: sl(A, "european_aqi"),
        pollen: Object.fromEntries(Object.keys(POLLEN).map((k) => [k, sl(A, `${k}_pollen`)])),
        daylight: j.daily.daylight_duration[i] / 3600,
        sunshine: j.daily.sunshine_duration ? j.daily.sunshine_duration[i] / 3600 : NaN,
      });
    });
  }
}
if (!days.length) {
  console.error("no days of this season in the data");
  process.exit(1);
}

const N = days.length;
const share = (n) => `${n} (${((100 * n) / N).toFixed(1)} %)`;
const count = (test) => days.filter(test).length;
const byMonth = {};
days.forEach((d) => (byMonth[d.month] = (byMonth[d.month] || 0) + 1));

const stats = days.map((d) => {
  const T = max(at(d.temp, DAY));
  const hot = DAY.find((h) => d.temp[h] === T);
  const lit = DAY.filter((h) => d.isDay[h] === 1);
  const litShare = (test) => (lit.length ? lit.filter((h) => test(h)).length / lit.length : 0);
  const kindHours = (k) => DAY.filter((h) => wetKind(d.code[h]) === k).length;
  return {
    d,
    T,
    delta: T - d.feels[hot],
    W: max(at(d.wind, DAY)),
    G: max(at(d.gust, DAY)),
    wet: DAY.filter((h) => wetKind(d.code[h])).length,
    rain: kindHours("rain"),
    snow: kindHours("snow"),
    sunny: litShare((h) => d.code[h] <= 1),
    grey: litShare((h) => [3, 45, 48].includes(d.code[h]) || !!wetKind(d.code[h])),
    fogLit: litShare((h) => d.vis[h] < 1000),
    fogAny: DAY.some((h) => d.vis[h] < 1000),
    aqi: max(at(d.aqi, DAY)),
  };
});

console.log(`season ${season}: ${N} city-days, by month ${JSON.stringify(byMonth)}`);
console.log(`lowest temperature ${min(days.flatMap((d) => d.temp))}, highest day maximum ${max(stats.map((s) => s.T))}`);

console.log("\nweather code | hours | city-days with it");
const hours = {};
const cityDays = {};
days.forEach((d) => {
  d.code.forEach((c) => (hours[c] = (hours[c] || 0) + 1));
  new Set(d.code).forEach((c) => (cityDays[c] = (cityDays[c] || 0) + 1));
});
CODES.forEach((c) => console.log(`${c} | ${hours[c] || 0} | ${cityDays[c] || 0}`));
const outside = Object.keys(hours).map(Number).filter((c) => !CODES.includes(c));
console.log(`codes outside the list: ${outside.length ? outside.join(", ") : "none"}`);

console.log("\nday maximum 7-21 h");
const bands = [
  ["up to -15", (t) => t <= -15],
  ["-15 to -8", (t) => t > -15 && t <= -8],
  ["-8 to -3", (t) => t > -8 && t <= -3],
  ["-3 to -1", (t) => t > -3 && t < -1],
  ["-1 to +1", (t) => t >= -1 && t <= 1],
  ["+1 to +3", (t) => t > 1 && t <= 3],
  ["+3 to +8", (t) => t > 3 && t < 8],
  ["+8 to +12", (t) => t >= 8 && t < 12],
  ["+12 to +18", (t) => t >= 12 && t < 18],
  ["+18 to +28", (t) => t >= 18 && t < 28],
  ["+28 and up", (t) => t >= 28],
];
bands.forEach(([label, test]) => {
  const n = count((d, i) => test(stats[i].T));
  if (n) console.log(`${label}: ${share(n)}`);
});

console.log("\nthermometer minus feels-like at the warmest hour");
[["under 3", (x) => x < 3], ["3 to 5", (x) => x >= 3 && x < 5], ["5 to 8", (x) => x >= 5 && x < 8], ["8 and more", (x) => x >= 8]].forEach(
  ([label, test]) => console.log(`${label}: ${share(stats.filter((s) => test(s.delta)).length)}`),
);

const line = (label, test) => console.log(`${label}: ${share(stats.filter(test).length)}`);
console.log("\nwind");
line("mean from 25 km/h or gusts from 40", (s) => s.W >= 25 || s.G >= 40);
line("gusts from 70", (s) => s.G >= 70);
console.log(`strongest gust: ${max(stats.map((s) => s.G))}`);

console.log("\nsky and visibility");
line("grey day (overcast, fog or precipitation in 70 % of light hours)", (s) => s.grey >= 0.7);
line("sunny day (codes 0-1 in 60 % of light hours)", (s) => s.sunny >= 0.6);
line("no sunshine at all", (s) => s.d.sunshine < 0.1);
line("visibility under 1000 m in some hour 7-21", (s) => s.fogAny);
line("visibility under 1000 m in 70 % of light hours", (s) => s.fogLit >= 0.7);

console.log("\nprecipitation, 7-21 h");
line("rain 3 hours and more", (s) => s.rain >= 3);
line("snow 3 hours and more", (s) => s.snow >= 3);
line("rain and snow on the same day", (s) => s.rain >= 1 && s.snow >= 1);
line("freezing drizzle or rain (56, 57, 66, 67) in some hour of the day", (s) => s.d.code.some((c) => [56, 57, 66, 67].includes(c)));
line("snow with mean wind from 30 or gusts from 50 in the same hour", (s) => DAY.some((h) => wetKind(s.d.code[h]) === "snow" && (s.d.wind[h] >= 30 || s.d.gust[h] >= 50)));
const freezing = stats.filter((s) => s.d.code.some((c) => [56, 57, 66, 67].includes(c)));
if (freezing.length) {
  const perCity = {};
  freezing.forEach((s) => (perCity[s.d.city] = (perCity[s.d.city] || 0) + 1));
  console.log(`  freezing by city: ${JSON.stringify(perCity)}`);
}
stats
  .filter((s) => s.d.code.some((c) => c >= 95))
  .forEach((s) => console.log(`  thunder: ${s.d.city} ${s.d.date}, day maximum ${s.T}`));

console.log("\nacross zero");
line("4-8 h at -1 or lower, day maximum +1 or higher", (s) => max(at(s.d.temp, MORNING)) <= -1 && s.T >= 1);
line("precipitation during 7-21 h and -1 or lower at 21 h", (s) => s.wet >= 1 && s.d.temp[21] <= -1);

console.log("\nby city: shortest and longest day (h), highest UV, days with air index from 60, highest air index");
[...new Set(days.map((d) => d.city))].sort().forEach((city) => {
  const own = stats.filter((s) => s.d.city === city);
  console.log(
    `${city}: day ${min(own.map((s) => s.d.daylight)).toFixed(2)}-${max(own.map((s) => s.d.daylight)).toFixed(2)}, uv ${max(own.flatMap((s) => s.d.uv)).toFixed(1)}, air from 60 ${own.filter((s) => s.aqi >= 60).length}, air max ${max(own.map((s) => s.aqi))}`,
  );
});

console.log("\npollen days at or above the threshold of the situation list");
Object.entries(POLLEN).forEach(([kind, limit]) => {
  const hit = stats.filter((s) => max(s.d.pollen[kind]) >= limit);
  if (!hit.length) return console.log(`${kind} from ${limit}: none`);
  const perMonth = {};
  hit.forEach((s) => (perMonth[s.d.month] = (perMonth[s.d.month] || 0) + 1));
  console.log(`${kind} from ${limit}: ${hit.length} days, by month ${JSON.stringify(perMonth)}, day maximum ${min(hit.map((s) => s.T))} to ${max(hit.map((s) => s.T))}`);
});
