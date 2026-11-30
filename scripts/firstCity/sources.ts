import { parseIp } from "@/middleware/firstCity/ipAddress";
import type { Place, PlaceRange } from "@/middleware/firstCity/ipCityTable";

export const splitCsv = (line: string): string[] => {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
};

export type Family = "v4" | "v6";

export const addressToBigInt = (
  raw: string,
): { family: Family; value: bigint } | null => {
  if (raw.includes(":")) {
    const ip = parseIp(raw.includes(".") ? null : raw);
    if (!ip || ip.kind !== "v6") return null;
    return {
      family: "v6",
      value: ip.groups.reduce(
        (acc, g) => (acc << BigInt(16)) | BigInt(g),
        BigInt(0),
      ),
    };
  }
  const ip = parseIp(raw);
  if (!ip || ip.kind !== "v4") return null;
  return { family: "v4", value: BigInt(ip.value) };
};

export const cidrToRange = (
  network: string,
): { family: Family; start: bigint; end: bigint } | null => {
  const [address, bitsRaw] = network.split("/");
  const parsed = addressToBigInt(address);
  const bits = Number(bitsRaw);
  if (!parsed || !Number.isInteger(bits)) return null;
  const width = parsed.family === "v4" ? 32 : 128;
  if (bits < 0 || bits > width) return null;
  const size = BigInt(1) << BigInt(width - bits);
  const start = parsed.value - (parsed.value % size);
  return { family: parsed.family, start, end: start + size - BigInt(1) };
};

const coordinate = (raw: string) => {
  const value = Number(raw);
  return raw.trim() !== "" && Number.isFinite(value) ? value : null;
};

export const cityWithoutDistrict = (city: string) =>
  city.replace(/\s*\([^)]*\)\s*$/, "").trim() || city;

export const dbIpRow = (
  line: string,
): { family: Family; range: PlaceRange } | null => {
  const [startRaw, endRaw, , country, , city, latRaw, lonRaw] = splitCsv(line);
  const start = addressToBigInt(startRaw ?? "");
  const end = addressToBigInt(endRaw ?? "");
  const lat = coordinate(latRaw ?? "");
  const lon = coordinate(lonRaw ?? "");
  if (!start || !end || start.family !== end.family) return null;
  if (!country || country === "ZZ" || !city || lat === null || lon === null)
    return null;
  return {
    family: start.family,
    range: {
      start: start.value,
      end: end.value,
      place: { country, city: cityWithoutDistrict(city), lat, lon },
    },
  };
};

export type GeoLiteCity = { country: string; city: string };

export const geoLiteLocationRow = (
  line: string,
): [string, GeoLiteCity] | null => {
  const cols = splitCsv(line);
  const [geonameId, , , , country] = cols;
  const city = cols[10];
  if (!geonameId || !/^\d+$/.test(geonameId)) return null;
  if (!country || !city) return null;
  return [geonameId, { country, city }];
};

export const geoLiteBlockRow = (
  line: string,
  cities: Map<string, GeoLiteCity>,
): { family: Family; range: PlaceRange } | null => {
  const [network, geonameId, , , , , , latRaw, lonRaw] = splitCsv(line);
  const range = cidrToRange(network ?? "");
  const city = geonameId ? cities.get(geonameId) : undefined;
  const lat = coordinate(latRaw ?? "");
  const lon = coordinate(lonRaw ?? "");
  if (!range || !city || lat === null || lon === null) return null;
  const place: Place = { country: city.country, city: city.city, lat, lon };
  return {
    family: range.family,
    range: { start: range.start, end: range.end, place },
  };
};

const samePlace = (a: Place, b: Place) =>
  a.country === b.country &&
  a.city === b.city &&
  a.lat === b.lat &&
  a.lon === b.lon;

export const createMerger = (
  primary: PlaceRange[],
  emit: (range: PlaceRange) => void,
) => {
  let pending: PlaceRange | null = null;
  const out = (range: PlaceRange) => {
    if (
      pending &&
      pending.end + BigInt(1) === range.start &&
      samePlace(pending.place, range.place)
    ) {
      pending.end = range.end;
      return;
    }
    if (pending) emit(pending);
    pending = { ...range };
  };

  let i = 0;
  let cursor = BigInt(0);
  const flushPrimaryUpTo = (pos: bigint) => {
    while (i < primary.length && primary[i].start <= pos) {
      out(primary[i]);
      const after = primary[i].end + BigInt(1);
      if (after > cursor) cursor = after;
      i += 1;
    }
  };

  const fallback = (f: PlaceRange) => {
    let pos = f.start;
    for (;;) {
      flushPrimaryUpTo(pos);
      if (pos < cursor) pos = cursor;
      if (pos > f.end) return;
      const next = i < primary.length ? primary[i].start : null;
      if (next !== null && next <= pos) continue;
      const end = next !== null && next <= f.end ? next - BigInt(1) : f.end;
      out({ start: pos, end, place: f.place });
      cursor = end + BigInt(1);
      pos = cursor;
    }
  };

  const finish = () => {
    while (i < primary.length) {
      out(primary[i]);
      i += 1;
    }
    if (pending) emit(pending);
    pending = null;
  };

  return { fallback, finish };
};

export const mergeRanges = (
  primary: PlaceRange[],
  fallback: PlaceRange[],
): PlaceRange[] => {
  const result: PlaceRange[] = [];
  const merger = createMerger(primary, (r) => result.push(r));
  fallback.forEach(merger.fallback);
  merger.finish();
  return result;
};
