import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import {
  allowedTypos,
  nameDistance,
  normalizeName,
} from "@/services/citySearch/normalize";
import type { LocalCandidate } from "@/services/citySearch/types";

type IndexFile = {
  countries: string[];
  places: { id: number[]; c: number[]; p: number[]; la: number[]; lo: number[] };
  names: string[];
  start: number[];
  owner: number[];
};

export type NameIndex = {
  countries: string[];
  id: Int32Array;
  country: Uint16Array;
  population: Int32Array;
  lat: Float32Array;
  lon: Float32Array;
  names: string[];
  start: Int32Array;
  owner: Int32Array;
  grams: Map<string, Int32Array>;
  counts: Uint8Array;
};

const INDEX_PATH = path.join(process.cwd(), "data", "city-search", "names.json.gz");
const GRAM_DEPTH = 16;
const MIN_QUERY = 3;
const PREFIX_LIMIT = 2000;
const MAX_CANDIDATES = 400;

const gramsOf = (value: string, depth: number) => {
  const padded = `^${value}`;
  const out: string[] = [];
  for (let i = 0; i < Math.min(padded.length - 1, depth); i += 1)
    out.push(padded.slice(i, i + 2));
  return out;
};

const buildGrams = (names: string[]) => {
  const sizes = new Map<string, number>();
  for (const name of names)
    for (const gram of gramsOf(name, GRAM_DEPTH))
      sizes.set(gram, (sizes.get(gram) ?? 0) + 1);

  const grams = new Map<string, Int32Array>();
  const fill = new Map<string, number>();
  for (const [gram, size] of sizes) {
    grams.set(gram, new Int32Array(size));
    fill.set(gram, 0);
  }
  names.forEach((name, i) => {
    gramsOf(name, GRAM_DEPTH).forEach((gram, pos) => {
      const at = fill.get(gram)!;
      grams.get(gram)![at] = i * GRAM_DEPTH + pos;
      fill.set(gram, at + 1);
    });
  });
  return grams;
};

export const buildIndex = (file: IndexFile): NameIndex => ({
  countries: file.countries,
  id: Int32Array.from(file.places.id),
  country: Uint16Array.from(file.places.c),
  population: Int32Array.from(file.places.p),
  lat: Float32Array.from(file.places.la),
  lon: Float32Array.from(file.places.lo),
  names: file.names,
  start: Int32Array.from([...file.start, file.owner.length]),
  owner: Int32Array.from(file.owner),
  grams: buildGrams(file.names),
  counts: new Uint8Array(file.names.length),
});

let cached: NameIndex | null | undefined;

export const loadIndex = (file = INDEX_PATH): NameIndex | null => {
  if (cached !== undefined) return cached;
  try {
    const parsed = JSON.parse(gunzipSync(readFileSync(file)).toString("utf8"));
    cached = buildIndex(parsed);
  } catch (error) {
    console.error(
      JSON.stringify({
        severity: "ERROR",
        route: "/api/cities/search",
        type: "CityIndexLoad",
        message: String(error),
      }),
    );
    cached = null;
  }
  return cached;
};

const firstAtLeast = (names: string[], value: string) => {
  let lo = 0;
  let hi = names.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (names[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

type Match = { typos: number; whole: boolean };

const better = (current: Match | undefined, next: Match) =>
  !current ||
  next.typos < current.typos ||
  (next.typos === current.typos && next.whole && !current.whole);

const collectNames = (index: NameIndex, query: string) => {
  const found = new Map<number, Match>();
  for (let i = firstAtLeast(index.names, query); i < index.names.length; i += 1) {
    const name = index.names[i];
    if (!name.startsWith(query) || found.size >= PREFIX_LIMIT) break;
    found.set(i, { typos: 0, whole: name.length === query.length });
  }

  const limit = allowedTypos(query.length);
  if (!limit) return found;

  const queryGrams = gramsOf(query, query.length);
  const needed = Math.max(1, queryGrams.length - 3 * limit);
  const { counts } = index;
  const touched: number[] = [];
  for (const [at, gram] of queryGrams.entries()) {
    if (queryGrams.indexOf(gram) !== at) continue;
    const list = index.grams.get(gram);
    if (!list) continue;
    for (let k = 0; k < list.length; k += 1) {
      const entry = list[k];
      if (Math.abs((entry % GRAM_DEPTH) - at) > limit) continue;
      const name = (entry / GRAM_DEPTH) | 0;
      if (counts[name] === 0) touched.push(name);
      if (counts[name] < 255) counts[name] += 1;
    }
  }

  for (const i of touched) {
    const count = counts[i];
    counts[i] = 0;
    if (count < needed || found.has(i)) continue;
    const distance = nameDistance(query, index.names[i], limit);
    if (!distance) continue;
    if (distance.whole !== null) found.set(i, { typos: distance.whole, whole: true });
    if (
      distance.prefix !== null &&
      better(found.get(i), { typos: distance.prefix, whole: false })
    )
      found.set(i, { typos: distance.prefix, whole: false });
  }
  return found;
};

export const searchNames = (index: NameIndex, raw: string): LocalCandidate[] => {
  const query = normalizeName(raw);
  if (query.length < MIN_QUERY) return [];

  const byPlace = new Map<number, LocalCandidate>();
  for (const [nameIdx, match] of collectNames(index, query)) {
    for (let k = index.start[nameIdx]; k < index.start[nameIdx + 1]; k += 1) {
      const place = index.owner[k];
      const current = byPlace.get(place);
      if (current && !better(current, match)) continue;
      byPlace.set(place, {
        id: index.id[place],
        countryCode: index.countries[index.country[place]],
        population: index.population[place],
        typos: match.typos,
        whole: match.whole,
      });
    }
  }

  return [...byPlace.values()]
    .sort(
      (a, b) =>
        a.typos - b.typos ||
        Number(b.whole) - Number(a.whole) ||
        b.population - a.population,
    )
    .slice(0, MAX_CANDIDATES);
};

export const nearestPosition = (
  index: NameIndex,
  lat: number,
  lon: number,
): number => {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return -1;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  let best = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < index.lat.length; i += 1) {
    const dLat = index.lat[i] - lat;
    const dLon = (index.lon[i] - lon) * cosLat;
    const distance = dLat * dLat + dLon * dLon;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return best;
};

export const countryAt = (
  index: NameIndex,
  lat: number,
  lon: number,
): string | null => {
  const best = nearestPosition(index, lat, lon);
  return best < 0 ? null : index.countries[index.country[best]];
};
