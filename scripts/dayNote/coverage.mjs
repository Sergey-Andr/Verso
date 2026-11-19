import fs from "node:fs";
import path from "node:path";

const [dir, hourArg = "9"] = process.argv.slice(2);
if (!dir) {
  console.error("usage: node scripts/dayNote/coverage.mjs <archive-dir> [hour]");
  process.exit(1);
}
const HOUR = Number(hourArg);
const DAY = [7, 21];
const hours = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const dayHours = hours(...DAY);

const wetKind = (c) => {
  if (!Number.isFinite(c) || c < 51) return null;
  if (c >= 95) return "thunder";
  if (c === 66 || c === 67) return "ice";
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snow";
  return "rain";
};
const max = (a) => Math.max(...a.filter(Number.isFinite));
const min = (a) => Math.min(...a.filter(Number.isFinite));

const loadCity = (file) => {
  const j = JSON.parse(fs.readFileSync(file, "utf8"));
  const H = j.hourly;
  const airFile = file.replace(/\.json$/, ".air.json");
  const A = fs.existsSync(airFile) ? JSON.parse(fs.readFileSync(airFile, "utf8")).hourly : null;
  const none = Array(24).fill(NaN);
  const probFile = file.replace(/\.json$/, ".prob.json");
  const P = fs.existsSync(probFile) ? JSON.parse(fs.readFileSync(probFile, "utf8")).daily.precipitation_probability_mean : [];
  const days = j.daily.time.map((date, i) => {
    const sl = (k) => (H[k] ? H[k].slice(i * 24, i * 24 + 24) : none);
    const al = (k) => (A && A[k] ? A[k].slice(i * 24, i * 24 + 24) : none);
    return {
      date,
      month: Number(date.slice(5, 7)),
      temp: sl("temperature_2m"),
      feels: sl("apparent_temperature"),
      hum: sl("relative_humidity_2m"),
      dew: sl("dew_point_2m"),
      wind: sl("wind_speed_10m"),
      gust: sl("wind_gusts_10m"),
      code: sl("weather_code"),
      isDay: sl("is_day"),
      vis: sl("visibility"),
      uv: sl("uv_index"),
      aqi: al("european_aqi"),
      pollen: {
        alder: al("alder_pollen"),
        birch: al("birch_pollen"),
        grass: al("grass_pollen"),
        mugwort: al("mugwort_pollen"),
        ragweed: al("ragweed_pollen"),
      },
      psum: j.daily.precipitation_sum[i],
      daylight: j.daily.daylight_duration[i] / 3600,
      prob: P[i],
    };
  });
  return days;
};

const f = (d) => {
  const lit = dayHours.filter((h) => d.isDay[h] === 1);
  const share = (hs, t) => (hs.length ? hs.filter((h) => t(d.code[h])).length / hs.length : 0);
  const sunnyC = (c) => c === 0 || c === 1;
  const greyC = (c) => c === 3 || c === 45 || c === 48 || !!wetKind(c);
  const wetH = dayHours.filter((h) => wetKind(d.code[h]));
  const T = max(dayHours.map((h) => d.temp[h]));
  const tH = dayHours.find((h) => d.temp[h] === T);
  const runs = [];
  hours(HOUR, DAY[1]).forEach((h) => {
    if (!wetKind(d.code[h])) return;
    const l = runs[runs.length - 1];
    if (l && h - l.to <= 2) l.to = h;
    else runs.push({ from: h, to: h });
  });
  const kinds = (k) => wetH.filter((h) => wetKind(d.code[h]) === k).length;
  return {
    T,
    F: d.feels[tH],
    dT: T - d.feels[tH],
    W: max(dayHours.map((h) => d.wind[h])),
    G: max(dayHours.map((h) => d.gust[h])),
    H: d.hum[tH],
    D: max(dayHours.map((h) => d.dew[h])),
    wet: wetH.length >= 3,
    wetH: wetH.length,
    rainH: kinds("rain"),
    snowH: kinds("snow"),
    dry: wetH.length === 0,
    sunny: share(lit, sunnyC) >= 0.6,
    sunShare: share(lit, sunnyC),
    grey: share(lit, greyC) >= 0.7,
    runs,
    morningMin: min(hours(4, 8).map((h) => d.temp[h])),
    nightMin: min(hours(0, 9).map((h) => d.temp[h])),
    t21: d.temp[21],
    eveW: max(hours(17, 21).map((h) => d.wind[h])),
    nowW: max(hours(HOUR, HOUR + 2).map((h) => d.wind[h])),
    strongLater: hours(HOUR + 2, DAY[1]).some((h) => d.wind[h] >= 25 || d.gust[h] >= 40),
    drizzleH: dayHours.filter((h) => d.code[h] >= 51 && d.code[h] <= 57).length,
    heavyRain: dayHours.some((h) => [65, 81, 82].includes(d.code[h])),
    heavySnow: dayHours.some((h) => [75, 86].includes(d.code[h])),
    thunder: dayHours.some((h) => d.code[h] >= 95),
    hail: dayHours.some((h) => d.code[h] === 96 || d.code[h] === 99),
    ice: dayHours.some((h) => d.code[h] === 66 || d.code[h] === 67),
    morningSun: share(hours(7, 13).filter((h) => d.isDay[h] === 1), sunnyC) >= 0.6,
    eveGrey: share(hours(15, 21), greyC) >= 0.7,
    clearsLater: lit.some((h, i) => h > HOUR && lit.slice(i).every((x) => sunnyC(d.code[x]))) && !sunnyC(d.code[HOUR]),
    eveDry: hours(18, 21).every((h) => !wetKind(d.code[h])),
    eveWet: hours(17, 21).some((h) => wetKind(d.code[h])),
    daylight: d.daylight,
    psum: d.psum,
    prob: d.prob,
    anyWet: wetH.length > 0,
    weekday: new Date(`${d.date}T12:00:00Z`).getUTCDay(),
    snowAny: d.code.some((c) => wetKind(c) === "snow"),
    nightWet: hours(0, 6).some((h) => wetKind(d.code[h])),
    commuteWet: hours(7, 9).some((h) => wetKind(d.code[h])) && hours(17, 19).some((h) => wetKind(d.code[h])) && hours(11, 15).every((h) => !wetKind(d.code[h])),
    dayMin: min(d.temp),
    uvMax: max(dayHours.map((h) => d.uv[h])),
    aqiMax: max(dayHours.map((h) => d.aqi[h])),
    pollen: Object.fromEntries(Object.entries(d.pollen).map(([k, v]) => [k, max(dayHours.map((h) => v[h]))])),
    fogMorning: hours(HOUR, 10).some((h) => d.vis[h] < 1000) && hours(12, 21).every((h) => !(d.vis[h] < 5000)),
    fogDay: lit.length > 0 && lit.filter((h) => d.vis[h] < 1000).length / lit.length >= 0.7,
    fogAny: dayHours.some((h) => d.vis[h] < 1000),
    hotBeforeThunder: (() => {
      const th = dayHours.find((h) => d.code[h] >= 95);
      return th !== undefined && hours(DAY[0], th).some((h) => d.temp[h] >= 27 && d.dew[h] >= 17);
    })(),
  };
};

const M = (...m) => (x) => m.includes(x);
const LIMITS = { alder: 50, birch: 100, grass: 50, mugwort: 30, ragweed: 20 };
const ALL = () => true;
const strong = (x) => x.W >= 25 || x.G >= 40;
const calmDry = (x) => x.runs.length === 0;

export const SITUATIONS = [
  ["s01", M(9, 10, 11, 12, 1, 2, 3, 4, 5), (x) => x.T >= 0 && x.T < 12 && strong(x) && x.dT >= 3 && calmDry(x)],
  ["s02", M(10, 11, 12, 1, 2, 3, 4), (x) => x.T >= 0 && x.T <= 8 && x.H >= 88 && x.W < 15 && calmDry(x)],
  ["s03", M(12, 1, 2), (x) => x.T >= -12 && x.T < 0 && x.W < 15 && x.G < 30 && calmDry(x)],
  ["s04", M(11, 12, 1, 2, 3), (x) => x.T < 0 && (x.W >= 15 || x.G >= 30) && x.dT >= 4],
  ["s05", M(1, 2, 3), (x) => x.T >= -12 && x.T < 0 && x.sunny && x.W < 15],
  ["s06", M(12, 1, 2), (x) => x.T <= -15],
  ["s07", M(12, 1, 2, 3), (x, y) => y && x.T >= 2 && y.T <= -1],
  ["s08", M(11, 12, 1, 2, 3), (x, y) => y && y.T >= 2 && y.dry && x.T <= -2],
  ["s09", M(11, 12, 1, 2, 3), (x, y, d, yd) => y && yd.psum >= 1 && y.T >= 1 && x.nightMin <= -1],
  ["s10", M(11, 12, 1, 2, 3), (x) => x.ice],
  ["s11", M(11, 12, 1, 2, 3), (x, y, d) => ([12, 1, 2].includes(d.month) ? x.T >= 8 : x.T >= 14)],
  ["s12", M(4, 5, 9, 10), (x) => x.morningMin <= 0 && x.T >= 10],
  ["s13", M(11, 12, 1, 2, 3), (x) => x.T >= -2 && x.T < 4 && !strong(x) && x.H < 88 && calmDry(x)],
  ["s14", M(9, 10, 11, 12, 1, 2, 3, 4), (x) => x.T >= 4 && x.T < 12 && !strong(x) && x.H < 88 && calmDry(x)],
  ["s15", M(3, 4, 5, 9, 10, 11), (x) => x.T >= 12 && x.T < 18 && !strong(x) && calmDry(x) && !x.sunny],
  ["s16", M(6, 7, 8), (x) => x.T < 18],
  ["s17", M(4, 5, 6, 7, 8, 9), (x) => x.T >= 18 && x.T < 28 && x.sunny && x.W < 20 && x.D < 17],
  ["s18", M(4, 5, 6, 7, 8, 9, 10), (x) => x.T >= 18 && x.T < 28 && !x.sunny && calmDry(x) && x.W < 20 && x.D < 17],
  ["s19", M(5, 6, 7, 8, 9), (x) => x.T >= 18 && x.T < 28 && x.D >= 17],
  ["s20", M(4, 5, 6, 7, 8, 9), (x) => x.T >= 15 && x.T < 28 && x.H <= 30],
  ["s21", M(5, 6, 7, 8, 9), (x) => x.T >= 28 && x.D >= 18 && x.W < 20],
  ["s22", M(5, 6, 7, 8, 9), (x) => x.T >= 28 && x.H <= 30 && x.W >= 20],
  ["s23", M(5, 6, 7, 8, 9), (x) => x.T >= 28 && x.sunny && x.D < 18 && x.W < 20],
  ["s24", M(5, 6, 7, 8), (x) => x.T >= 33],
  ["s26", M(4, 5, 6, 7, 8), (x) => x.uvMax >= 6 && x.T <= 22],
  ["s25", M(6, 7, 8, 9), (x) => x.t21 >= 24],
  ["s27", ALL, (x, y) => y && x.T - y.T >= 6 && y.T >= 3],
  ["s28", M(12, 1, 2), (x, y) => y && y.T <= -8 && x.T - y.T >= 6 && x.T <= 0],
  ["s29", ALL, (x, y) => y && y.T - x.T >= 6 && x.T >= 1 && x.T <= 15],
  ["s30", M(6, 7, 8), (x, y) => y && y.T >= 28 && y.T - x.T >= 6],
  ["s31", M(9, 10, 11, 12, 1, 2, 3, 4, 5), (x) => x.runs.length === 1 && x.runs[0].from <= HOUR && x.runs[0].to >= 20 && x.rainH >= x.snowH && x.T <= 12],
  ["s32", M(3, 4, 5, 6, 7, 8, 9, 10, 11), (x) => x.runs.length === 1 && x.runs[0].from <= HOUR && x.runs[0].to >= 20 && x.rainH >= x.snowH && x.T > 12],
  ["s33", ALL, (x, y) => y && y.wet && x.runs.length === 1 && x.runs[0].from <= HOUR && x.runs[0].to >= 20 && x.rainH >= x.snowH],
  ["s34", ALL, (x, y, d, yd, t1, t2) => t1 && t2 && x.wet && x.rainH >= x.snowH && t1.wet && t2.wet],
  ["s35", ALL, (x, y, d, yd, t1) => y && t1 && y.wet && x.wet && !t1.wet],
  ["s36", ALL, (x) => x.runs.length === 1 && x.runs[0].from <= HOUR && x.runs[0].to < 20 && x.rainH >= x.snowH],
  ["s37", ALL, (x) => x.runs.length >= 1 && x.runs[0].from > HOUR && x.rainH >= x.snowH],
  ["s38", ALL, (x) => x.runs.length >= 2 && x.rainH >= x.snowH],
  ["s39", M(9, 10, 11, 12, 1, 2, 3, 4), (x) => x.rainH >= 3 && strong(x) && x.T <= 12 && x.dT >= 4],
  ["s40", M(10, 11, 12, 1, 2, 3, 4), (x) => x.drizzleH >= 5 && x.psum <= 2],
  ["s41", M(5, 6, 7, 8, 9), (x) => x.heavyRain],
  ["s42", ALL, (x, y, d, yd, t1) => t1 && t1.wet && x.runs.length === 0 && x.wetH > 0],
  ["s43", ALL, (x, y, d, yd, t1, t2) => t1 && t2 && x.dry && t1.wet && !t2.wet],
  ["s44", ALL, (x, y, d, yd, t1, t2) => t1 && t2 && x.dry && t1.wet && t2.wet],
  ["s45", ALL, (x, y) => y && y.wet && x.dry && !x.sunny],
  ["s46", ALL, (x, y) => y && y.wet && x.dry && x.sunny],
  ["s47", M(4, 5, 6, 7, 8, 9), (x) => x.thunder],
  ["s48", M(6, 7, 8), (x) => x.hotBeforeThunder],
  ["s49", M(5, 6, 7, 8), (x) => x.hail],
  ["s50", M(11, 12, 1, 2, 3), (x) => x.snowH >= 3 && x.T <= -2],
  ["s51", M(11, 12, 1, 2, 3, 4), (x) => x.snowH >= 3 && x.T > -2 && x.T < 4],
  ["s52", M(11, 12, 1, 2, 3, 4), (x) => x.snowH >= 1 && x.rainH >= 1],
  ["s53", M(12, 1, 2, 3), (x) => x.heavySnow],
  ["s54", M(12, 1, 2, 3), (x) => x.snowH >= 1 && (x.W >= 30 || x.G >= 50)],
  ["s55", M(12, 1, 2, 3), (x, y) => y && x.snowH >= 3 && y.snowH >= 3],
  ["s56", M(11, 12, 1, 2, 3, 4), (x) => x.runs.length === 1 && x.runs[0].from <= HOUR && x.runs[0].to < 20 && x.snowH > x.rainH],
  ["s57", M(11, 12, 1, 2, 3, 4), (x) => x.runs.length >= 1 && x.runs[0].from > HOUR && x.snowH > x.rainH],
  ["s58", M(11, 12, 1, 2, 3, 4), (x) => x.runs.length >= 2 && x.snowH > x.rainH],
  ["s59", M(3, 4, 5, 6, 7, 8, 9, 10, 11), (x) => x.T >= 12 && strong(x) && calmDry(x)],
  ["s60", ALL, (x) => x.G >= 70],
  ["s61", ALL, (x) => x.nowW < 20 && x.strongLater],
  ["s62", ALL, (x) => strong(x) && x.eveW < 15],
  ["s63", ALL, (x, y) => y && y.grey && x.sunny],
  ["s64", M(11, 12, 1, 2, 3), (x) => x.sunny && x.T >= 0 && x.T < 8 && !strong(x)],
  ["s65", M(3, 4, 5, 9, 10, 11), (x) => x.sunny && x.T >= 8 && x.T < 18],
  ["s66", ALL, (x) => x.grey && calmDry(x) && !strong(x)],
  ["s67", M(10, 11, 12, 1, 2, 3), (x, y, d, yd, t1) => y && t1 && x.grey && y.grey && t1.grey],
  ["s68", M(11, 12, 1), (x) => x.grey && x.daylight <= 8.5],
  ["s69", ALL, (x) => x.clearsLater],
  ["s70", ALL, (x) => x.morningSun && x.eveGrey],
  ["s71", ALL, (x) => x.sunShare >= 0.2 && x.sunShare < 0.6 && calmDry(x)],
  ["s96", M(11, 12, 1, 2, 3), (x) => x.morningMin <= -1 && x.T >= 3],
  ["s97", M(11, 12, 1, 2, 3), (x) => x.wetH >= 1 && x.t21 <= -1],
  ["s72", M(5, 6, 7), (x) => x.daylight >= 16 && x.eveDry],
  ["s73", ALL, (x) => x.fogMorning],
  ["s74", M(10, 11, 12, 1, 2, 3), (x) => x.fogDay],
  ["s75", M(12, 1, 2), (x) => x.fogAny && x.T <= -2],
  ["s76", M(10, 11, 12, 1, 2, 3), (x) => x.aqiMax >= 60 && x.W < 10],
  ["s77", M(4, 5, 6, 7, 8, 9), (x) => x.aqiMax >= 60 && x.T >= 15],
  ["s78", M(2, 3, 4), (x) => x.pollen.alder >= 50],
  ["s79", M(4, 5), (x) => x.pollen.birch >= 100],
  ["s80", M(5, 6, 7), (x) => x.pollen.grass >= 50],
  ["s81", M(7, 8, 9), (x) => x.pollen.mugwort >= 30],
  ["s82", M(8, 9), (x) => x.pollen.ragweed >= 20],
  ["s83", M(4, 5, 6, 7), (x, y) => y && x.wet && Object.entries(LIMITS).some(([k, l]) => y.pollen[k] >= l && x.pollen[k] < l / 2)],
];

export const TOMORROW = [
  ["s84", ALL, (x, t1, t2) => !x.wet && t1.wet && !t2.wet && t1.rainH >= t1.snowH],
  ["s85", ALL, (x, t1, t2) => !x.wet && t1.wet && t2.wet],
  ["s86", ALL, (x, t1) => (x.wet || x.eveWet) && t1.wet],
  ["s87", ALL, (x, t1) => x.eveWet && !t1.wet],
  ["s88", M(11, 12, 1, 2, 3, 4), (x, t1) => t1.snowH >= 3],
  ["s89", ALL, (x, t1) => strong(t1)],
  ["s90", ALL, (x, t1) => !x.sunny && t1.sunny && !t1.wet],
  ["s120", ALL, (x, t1, t2, c) => x.sunny && t1.sunny && !t1.wet && !span(c, -3, 0, (f) => f.sunny)],
  ["s123", ALL, (x, t1, t2, c) => t1.sunny && !t1.wet && span(c, -3, 0, (f) => f.sunny)],
  ["s91", ALL, (x, t1) => x.sunShare >= 0.2 && t1.sunShare < 0.2 && !t1.wet],
  ["s121", ALL, (x, t1, t2, c) => x.sunShare < 0.2 && t1.sunShare < 0.2 && !t1.wet && !span(c, -3, 0, (f) => f.sunShare < 0.2)],
  ["s122", ALL, (x, t1, t2, c) => t1.sunShare < 0.2 && !t1.wet && span(c, -3, 0, (f) => f.sunShare < 0.2)],
  ["s92", ALL, (x, t1) => t1.T - x.T >= 6],
  ["s93", ALL, (x, t1) => x.T - t1.T >= 6 && t1.T >= 1],
  ["s94", M(11, 12, 1, 2, 3), (x, t1) => x.T >= 1 && t1.T <= -2],
  ["s95", M(5, 6, 7, 8), (x, t1) => t1.T >= 28 && x.T <= 25],
  ["s99", ALL, (x, t1) => x.sunShare < 0.2 && t1.sunShare >= 0.2 && t1.sunShare < 0.6 && !t1.wet],
  ["s124", ALL, (x, t1) => x.sunShare >= 0.2 && t1.sunShare >= 0.2 && t1.sunShare < 0.6 && !t1.wet],
  ["s100", ALL, (x, t1) => t1.wetH >= 1 && t1.wetH < 3],
  ["s98", M(11, 12, 1, 2, 3), (x, t1) => x.wetH >= 1 && x.T >= 1 && t1.nightMin <= -1],
];

const tomorrowMode = HOUR >= 20;
const span = (c, from, to, test) => {
  for (let k = from; k <= to; k++) if (!c.feats[c.i + k] || !test(c.feats[c.i + k])) return false;
  return true;
};
const countIn = (c, from, to, test) => {
  let n = 0;
  for (let k = from; k <= to; k++) if (c.feats[c.i + k] && test(c.feats[c.i + k])) n++;
  return n;
};
SITUATIONS.push(
  ["s101", ALL, (x, y, d, yd, t1, t2, c) => span(c, -3, 0, (f) => f.wet)],
  ["s102", ALL, (x, y, d, yd, t1, t2, c) => x.wet && countIn(c, 1, 6, (f) => f.wet) >= 5],
  ["s103", M(4, 5, 6, 7, 8, 9, 10), (x, y, d, yd, t1, t2, c) => x.wet && span(c, -7, -1, (f) => !f.wet)],
  ["s104", ALL, (x, y, d, yd, t1, t2, c) => countIn(c, 0, 4, (f) => f.anyWet && f.prob <= 35 && f.psum < 1) >= 3],
  ["s105", M(10, 11, 12, 1, 2, 3), (x, y, d, yd, t1, t2, c) => span(c, -4, 0, (f) => f.grey)],
  ["s106", M(6, 7, 8), (x, y, d, yd, t1, t2, c) => span(c, -1, 1, (f) => f.T >= 28)],
  ["s107", M(12, 1, 2), (x, y, d, yd, t1, t2, c) => span(c, 0, 3, (f) => f.T <= -5)],
  ["s109", ALL, (x, y, d, yd, t1, t2, c) => (x.weekday === 0 || x.weekday === 6) && x.wet && countIn(c, -5, -1, (f) => !f.wet) >= 3],
  ["s110", ALL, (x, y, d, yd, t1, t2, c) => (x.weekday === 0 || x.weekday === 6) && x.sunny && x.dry && countIn(c, -5, -1, (f) => f.wet) >= 3],
  ["s111", ALL, (x) => x.commuteWet],
  ["s112", M(3, 4, 5, 6, 7, 8, 9, 10), (x, y, d, yd, t1, t2) => t1 && t2 && x.T >= 12 && x.T - t1.T >= 6 && x.T - t2.T >= 6],
  ["s113", ALL, (x, y, d, yd, t1) => y && t1 && y.wet && t1.wet && x.dry],
  ["s114", ALL, (x) => x.nightWet && x.dry],
  ["s115", M(3, 4, 5, 6, 7, 8, 9, 10), (x, y, d, yd, t1, t2, c) => x.T - 3 >= Math.max(...[-1, 1, 2, 3, 4, 5, 6].map((k) => c.feats[c.i + k]?.T ?? -99))],
  ["s116", M(10, 11, 12), (x, y, d, yd, t1, t2, c) => x.snowAny && c.i >= 7 && span(c, -7, -1, (f) => !f.snowAny)],
  ["s117", M(9, 10, 11), (x, y, d, yd, t1, t2, c) => x.nightMin <= 0 && c.i >= 7 && span(c, -7, -1, (f) => f.dayMin > 0)],
  ["s118", M(3, 4), (x, y, d, yd, t1, t2, c) => x.T >= 15 && c.i >= 7 && span(c, -7, -1, (f) => f.T < 15)],
  ["s119", M(5, 6), (x, y, d, yd, t1, t2, c) => x.T >= 28 && c.i >= 7 && span(c, -7, -1, (f) => f.T < 28)],
  ["s108", M(4, 5, 6, 7, 8, 9), (x, y, d, yd, t1, t2, c) => x.T >= 15 && span(c, -7, 0, (f) => !f.wet)],
);

const SEASONS = [
  ["a", M(11, 12, 1, 2, 3)],
  ["b", M(4, 5, 9, 10)],
  ["c", M(6, 7, 8)],
];
export const SEASON_SPLIT = new Set(
  "s33 s34 s35 s36 s37 s38 s42 s43 s44 s45 s46 s60 s61 s62 s63 s66 s69 s70 s71 s73 s84 s85 s86 s87 s89 s90 s120 s123 s91 s121 s122 s99 s124 s100 s101 s102 s104 s109 s110 s111 s113 s114".split(" "),
);
for (const list of [SITUATIONS, TOMORROW]) {
  const split = list.flatMap(([id, m, p]) =>
    SEASON_SPLIT.has(id) ? SEASONS.map(([k, sm]) => [id + k, (n) => m(n) && sm(n), p]) : [[id, m, p]],
  );
  list.splice(0, list.length, ...split);
}

const cities = fs.readdirSync(dir).filter((n) => n.endsWith(".json") && !n.endsWith(".air.json") && !n.endsWith(".prob.json"));
const uncovered = [];
const perDay = [];
const counts = {};
let total = 0;
for (const file of cities) {
  const days = loadCity(path.join(dir, file));
  const feats = days.map(f);
  for (let i = 1; i < days.length - 2; i++) {
    if (!days[i].date.startsWith("2025")) continue;
    total++;
    const args = [feats[i], feats[i - 1], days[i], days[i - 1], feats[i + 1], feats[i + 2], { feats, i }];
    const hit = tomorrowMode
      ? TOMORROW.filter(([, m, p]) => m(days[i + 1].month) && p(feats[i], feats[i + 1], feats[i + 2], { feats, i })).map(([id]) => id)
      : SITUATIONS.filter(([, m, p]) => m(days[i].month) && p(...args)).map(([id]) => id);
    hit.forEach((id) => (counts[id] = (counts[id] || 0) + 1));
    perDay.push({ city: file.replace(".json", ""), date: days[i].date, hits: hit });
    if (!hit.length) {
      const x = tomorrowMode ? feats[i + 1] : feats[i];
      uncovered.push(
        `${file.replace(".json", "")} ${days[i].date} T${x.T.toFixed(0)} F${x.F.toFixed(0)} W${x.W.toFixed(0)} G${x.G.toFixed(0)} H${x.H} D${x.D.toFixed(0)} wetH${x.wetH} rain${x.rainH} snow${x.snowH} sun${x.sunShare.toFixed(2)} grey${x.grey ? 1 : 0}`,
      );
    }
  }
}
if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, JSON.stringify(perDay));
console.log(`days ${total}, uncovered ${uncovered.length}`);
console.log(Object.entries(counts).sort().map(([k, v]) => `${k}:${v}`).join(" "));
const silent = (tomorrowMode ? TOMORROW : SITUATIONS).map(([id]) => id).filter((id) => !counts[id]);
console.log(`never matched: ${silent.join(" ") || "none"}`);
console.log(uncovered.join("\n"));
