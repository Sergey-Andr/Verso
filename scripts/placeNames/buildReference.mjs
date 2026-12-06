import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { download, readZipEntry } from "../geonames/zip.mjs";

const BASE = "https://download.geonames.org/export/dump";
const OUT = path.join("src", "app", "api", "translate", "place", "reference.json");
const LOCALES = ["uk", "ru"];
const EXAMPLES_LARGEST = 3;
const EXAMPLES_SMALL = 22;
const SMALL_POPULATION = 50_000;
const FAMOUS_POPULATION = 300_000;
const CONCURRENCY = 4;
const REGION_EXAMPLES = 3;
const SEED = 30112026;

const log = (message) => process.stdout.write(`[placeNames] ${message}\n`);

const arg = (name) => {
  const prefix = `--${name}=`;
  return process.argv.find((a) => a.startsWith(prefix))?.slice(prefix.length);
};

const cacheDir = arg("cache");

const fetchDump = async (relative) => {
  if (cacheDir) {
    const local = path.join(cacheDir, relative.replace(/\//g, "_"));
    try {
      return await readFile(local);
    } catch {
      const buf = await download(`${BASE}/${relative}`);
      await mkdir(cacheDir, { recursive: true });
      await writeFile(local, buf);
      return buf;
    }
  }
  return download(`${BASE}/${relative}`);
};

const lines = (text) => text.split("\n").filter(Boolean);

const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;

const isBareName = (source, target) => !/[()]/.test(target) && words(target) <= words(source);

const random = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = (list, next) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const readCities = async () => {
  const zip = await fetchDump("cities1000.zip");
  const byCountry = new Map();
  for (const line of lines(readZipEntry(zip, "cities1000.txt").toString("utf8"))) {
    const r = line.split("\t");
    const country = r[8];
    if (!country) continue;
    if (!byCountry.has(country)) byCountry.set(country, new Map());
    byCountry.get(country).set(r[0], { name: r[1], ascii: r[2], population: Number(r[14]) || 0 });
  }
  return byCountry;
};

const readRegions = async () => {
  const txt = (await fetchDump("admin1CodesASCII.txt")).toString("utf8");
  const byCountry = new Map();
  for (const line of lines(txt)) {
    const [code, name, , id] = line.split("\t");
    const country = code.split(".")[0];
    if (!byCountry.has(country)) byCountry.set(country, new Map());
    byCountry.get(country).set(id, { name });
  }
  return byCountry;
};

const readNames = async (country, cities) => {
  const zip = await fetchDump(`alternatenames/${country}.zip`);
  const names = new Map();
  for (const line of lines(readZipEntry(zip, `${country}.txt`).toString("utf8"))) {
    const r = line.split("\t");
    const [, id, lang, value, preferred, , , historic] = r;
    if (!cities.has(id) || !LOCALES.includes(lang) || historic === "1") continue;
    if (!names.has(id)) names.set(id, {});
    const entry = names.get(id);
    if (!entry[lang] || preferred === "1") entry[lang] = value;
  }
  return names;
};

const seedOf = (country) =>
  [...country].reduce((acc, ch) => Math.imul(acc ^ ch.charCodeAt(0), 16777619), SEED);

const countryReference = async (country, cities, regions) => {
  const next = random(seedOf(country));
  const names = await readNames(country, new Map([...cities, ...regions]));
  const regionExamples = [...regions]
    .filter(([id]) => names.get(id)?.uk && names.get(id)?.ru)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, REGION_EXAMPLES)
    .map(([id, region]) => [region.name, names.get(id).uk, names.get(id).ru]);
  const rows = [];
  const famous = [];
  for (const [id, named] of names) {
    const city = cities.get(id);
    if (!city) continue;
    if (named.uk && named.ru && isBareName(city.name, named.uk) && isBareName(city.name, named.ru))
      rows.push({ ...city, uk: named.uk, ru: named.ru });
    if (city.population >= FAMOUS_POPULATION) famous.push({ ...city, ...named });
  }
  const largest = [...rows].sort((a, b) => b.population - a.population);
  const small = shuffle(
    rows.filter((r) => r.population < SMALL_POPULATION),
    next,
  );
  const picked = [];
  const seen = new Set();
  for (const row of [...largest.slice(0, EXAMPLES_LARGEST), ...small]) {
    if (picked.length >= EXAMPLES_LARGEST + EXAMPLES_SMALL) break;
    if (seen.has(row.name)) continue;
    seen.add(row.name);
    picked.push([row.name, row.uk, row.ru]);
  }
  return { examples: picked, famous, regionExamples };
};

const main = async () => {
  log("скачиваю cities1000");
  const byCountry = await readCities();
  const regionsByCountry = await readRegions();
  const countries = [...byCountry.keys()].sort();
  log(`стран в cities1000: ${countries.length}`);

  const examples = {};
  const regionExamples = {};
  const famous = { uk: {}, ru: {} };
  const namesakes = {};
  for (const [country, cities] of byCountry)
    for (const city of cities.values())
      if (city.population >= FAMOUS_POPULATION)
        for (const name of new Set([city.name, city.ascii].map((n) => n.toLowerCase())))
          namesakes[name] = [...new Set([...(namesakes[name] ?? []), country])].sort();
  const failed = [];
  let index = 0;

  const worker = async () => {
    while (index < countries.length) {
      const country = countries[index];
      index += 1;
      try {
        const ref = await countryReference(
          country,
          byCountry.get(country),
          regionsByCountry.get(country) ?? new Map(),
        );
        if (ref.examples.length) examples[country] = ref.examples;
        if (ref.regionExamples.length) regionExamples[country] = ref.regionExamples;
        for (const city of ref.famous)
          for (const locale of LOCALES)
            if (city[locale])
              famous[locale][city[locale].toLocaleLowerCase(locale)] = `${city.name}|${country}`;
      } catch (error) {
        failed.push(`${country}: ${error.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const sorted = (obj) =>
    Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
  const reference = {
    source: "GeoNames cities1000 + alternatenames",
    builtAt: new Date().toISOString().slice(0, 10),
    examples: sorted(examples),
    regionExamples: sorted(regionExamples),
    famous: { uk: sorted(famous.uk), ru: sorted(famous.ru) },
    namesakes: sorted(namesakes),
  };
  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, `${JSON.stringify(reference)}\n`);
  log(
    `примеры для ${Object.keys(examples).length} стран, областей для ${Object.keys(regionExamples).length}, тёзок ${Object.keys(namesakes).length}, известных названий uk ${Object.keys(famous.uk).length}, ru ${Object.keys(famous.ru).length} → ${OUT}`,
  );
  if (failed.length) log(`не скачались: ${failed.join("; ")}`);
};

main().catch((error) => {
  process.stderr.write(`${error.stack ?? error}\n`);
  process.exit(1);
});
