import { mkdir, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { download, readZipEntry } from "../geonames/zip.mjs";
import { normalizeName } from "@/services/citySearch/normalize";
import { EXCLUDED_COUNTRIES } from "@/services/citySearch/countries";

const SOURCE = "https://download.geonames.org/export/dump/cities1000.zip";
const OUT = path.join("data", "city-search", "names.json.gz");

const COL = {
  id: 0,
  name: 1,
  ascii: 2,
  alternates: 3,
  lat: 4,
  lon: 5,
  country: 8,
  population: 14,
};

const SCRIPT_OK = /^[\p{Script=Latin}\p{Script=Cyrillic}' ’ʼ\-.]+$/u;

const keepName = (name: string, alternate: boolean) => {
  if (name.length < 2 || !SCRIPT_OK.test(name)) return false;
  if (name === name.toUpperCase() && name.length <= 4) return false;
  if (alternate && name === name.toLowerCase()) return false;
  return true;
};

const main = async () => {
  console.log(`[city-search] загружаю ${SOURCE}`);
  const zip = await download(SOURCE);
  const text = readZipEntry(zip, "cities1000.txt").toString("utf8");

  const countries: string[] = [];
  const countryIndex = new Map<string, number>();
  const places = { id: [] as number[], c: [] as number[], p: [] as number[], la: [] as number[], lo: [] as number[] };
  const owners = new Map<string, number[]>();

  for (const line of text.split("\n")) {
    if (!line) continue;
    const row = line.split("\t");
    const country = row[COL.country];
    if (!country || EXCLUDED_COUNTRIES.includes(country)) continue;

    if (!countryIndex.has(country)) {
      countryIndex.set(country, countries.length);
      countries.push(country);
    }
    const place = places.id.length;
    places.id.push(Number(row[COL.id]));
    places.c.push(countryIndex.get(country)!);
    places.p.push(Number(row[COL.population]) || 0);
    places.la.push(Math.round(Number(row[COL.lat]) * 100) / 100);
    places.lo.push(Math.round(Number(row[COL.lon]) * 100) / 100);

    const raw = [
      [row[COL.name], false],
      [row[COL.ascii], false],
      ...(row[COL.alternates] ?? "").split(",").map((n) => [n, true] as const),
    ] as const;
    const seen = new Set<string>();
    for (const [name, alternate] of raw) {
      if (!name || !keepName(name, alternate)) continue;
      const normalized = normalizeName(name);
      if (normalized.length < 2 || seen.has(normalized)) continue;
      seen.add(normalized);
      const list = owners.get(normalized);
      if (list) list.push(place);
      else owners.set(normalized, [place]);
    }
  }

  const names = [...owners.keys()].sort();
  const start: number[] = [];
  const owner: number[] = [];
  for (const name of names) {
    start.push(owner.length);
    owner.push(...owners.get(name)!);
  }

  const payload = {
    source: SOURCE,
    builtAt: new Date().toISOString().slice(0, 10),
    countries,
    places,
    names,
    start,
    owner,
  };
  const gz = gzipSync(JSON.stringify(payload), { level: 9 });
  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, gz);
  console.log(
    `[city-search] мест ${places.id.length}, названий ${names.length}, связей ${owner.length}, файл ${(gz.length / 1048576).toFixed(1)} МБ`,
  );
};

await main();
