import { readFileSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import path from "node:path";
import { parseIp } from "@/middleware/firstCity/ipAddress";

export type Place = {
  country: string;
  city: string;
  lat: number;
  lon: number;
};

export type PlaceRange = { start: bigint; end: bigint; place: Place };

export type IpCityTable = {
  sources: string[];
  builtAt: string;
  countries: string[];
  placeLat: Float32Array;
  placeLon: Float32Array;
  placeCountry: Uint16Array;
  placeNameEnd: Uint32Array;
  names: Uint8Array;
  v4Start: Uint32Array;
  v4Place: Uint32Array;
  v6Hi: Uint32Array;
  v6Lo: Uint32Array;
  v6Place: Uint32Array;
};

export const IP_CITY_TABLE_PATH = path.join(
  process.cwd(),
  "data",
  "first-city",
  "ip-city.bin.br",
);

const MAGIC = "VFC1";
const NONE = 0xffffffff;
const U32 = BigInt(0xffffffff);
const SHIFT_64 = BigInt(64);
const SHIFT_96 = BigInt(96);
const ONE = BigInt(1);
const LIMITS = { v4: ONE << BigInt(32), v6: ONE << BigInt(128) };

const placeKey = (p: Place) => `${p.country}|${p.city}|${p.lat}|${p.lon}`;

type Starts = {
  hi: number[];
  lo: number[];
  place: number[];
  next: bigint | null;
};

const emptyStarts = (): Starts => ({ hi: [], lo: [], place: [], next: null });

const splitV4 = (s: bigint) => ({ hi: 0, lo: Number(s) });
const splitV6 = (s: bigint) => ({
  hi: Number((s >> SHIFT_96) & U32),
  lo: Number((s >> SHIFT_64) & U32),
});

const pushStart = (
  starts: Starts,
  split: (s: bigint) => { hi: number; lo: number },
  start: bigint,
  place: number,
) => {
  const { hi, lo } = split(start);
  const n = starts.hi.length;
  if (n && starts.hi[n - 1] === hi && starts.lo[n - 1] === lo) {
    starts.place[n - 1] = place;
    if (n > 1 && starts.place[n - 2] === place) {
      starts.hi.pop();
      starts.lo.pop();
      starts.place.pop();
    }
    return;
  }
  if (n && starts.place[n - 1] === place) return;
  starts.hi.push(hi);
  starts.lo.push(lo);
  starts.place.push(place);
};

export type Family = "v4" | "v6";

export const createIpCityTableBuilder = () => {
  const places: Place[] = [];
  const placeIndex = new Map<string, number>();
  const countries: string[] = [];
  const countryIndex = new Map<string, number>();
  const indexOf = (p: Place) => {
    const key = placeKey(p);
    let i = placeIndex.get(key);
    if (i === undefined) {
      i = places.length;
      placeIndex.set(key, i);
      places.push(p);
      if (!countryIndex.has(p.country)) {
        countryIndex.set(p.country, countries.length);
        countries.push(p.country);
      }
    }
    return i;
  };
  const families = { v4: emptyStarts(), v6: emptyStarts() };
  const splits = { v4: splitV4, v6: splitV6 };

  const add = (family: Family, range: PlaceRange) => {
    const starts = families[family];
    const split = splits[family];
    if (starts.next !== null && range.start > starts.next)
      pushStart(starts, split, starts.next, NONE);
    pushStart(starts, split, range.start, indexOf(range.place));
    starts.next = range.end + ONE;
  };

  const encode = (sources: string[], builtAt: string) => {
    for (const family of ["v4", "v6"] as const) {
      const starts = families[family];
      if (starts.next !== null && starts.next < LIMITS[family])
        pushStart(starts, splits[family], starts.next, NONE);
      starts.next = null;
    }
    return encodeParts({
      places,
      countries,
      countryIndex,
      v4: families.v4,
      v6: families.v6,
      sources,
      builtAt,
    });
  };

  return { add, encode };
};

export const encodeIpCityTable = ({
  v4,
  v6,
  sources,
  builtAt,
}: {
  v4: PlaceRange[];
  v6: PlaceRange[];
  sources: string[];
  builtAt: string;
}): Buffer => {
  const builder = createIpCityTableBuilder();
  v4.forEach((r) => builder.add("v4", r));
  v6.forEach((r) => builder.add("v6", r));
  return builder.encode(sources, builtAt);
};

const align4 = (n: number) => (n + 3) & ~3;

const encodeParts = ({
  places,
  countries,
  countryIndex,
  v4,
  v6,
  sources,
  builtAt,
}: {
  places: Place[];
  countries: string[];
  countryIndex: Map<string, number>;
  v4: Starts;
  v6: Starts;
  sources: string[];
  builtAt: string;
}): Buffer => {
  const v4Count = v4.hi.length;
  const v6Count = v6.hi.length;
  const encoder = new TextEncoder();
  const nameBytes = places.map((p) => encoder.encode(p.city));
  const namesLength = nameBytes.reduce((sum, b) => sum + b.length, 0);

  const header = Buffer.from(
    JSON.stringify({
      sources,
      builtAt,
      countries,
      places: places.length,
      namesLength,
      v4: v4Count,
      v6: v6Count,
    }),
  );
  const headerEnd = align4(8 + header.length);
  const n = places.length;
  const sizes = [
    n * 4,
    n * 4,
    align4(n * 2),
    n * 4,
    align4(namesLength),
    v4Count * 4,
    v4Count * 4,
    v6Count * 4,
    v6Count * 4,
    v6Count * 4,
  ];
  const out = Buffer.alloc(headerEnd + sizes.reduce((a, b) => a + b, 0));
  out.write(MAGIC, 0, "latin1");
  out.writeUInt32LE(header.length, 4);
  header.copy(out, 8);

  let offset = headerEnd;
  const take = (bytes: number) => {
    const at = offset;
    offset += bytes;
    return at;
  };
  const lat = new Float32Array(out.buffer, out.byteOffset + take(sizes[0]), n);
  const lon = new Float32Array(out.buffer, out.byteOffset + take(sizes[1]), n);
  const country = new Uint16Array(
    out.buffer,
    out.byteOffset + take(sizes[2]),
    n,
  );
  const nameEnd = new Uint32Array(
    out.buffer,
    out.byteOffset + take(sizes[3]),
    n,
  );
  const namesAt = take(sizes[4]);
  let nameOffset = 0;
  places.forEach((p, i) => {
    lat[i] = p.lat;
    lon[i] = p.lon;
    country[i] = countryIndex.get(p.country)!;
    out.set(nameBytes[i], namesAt + nameOffset);
    nameOffset += nameBytes[i].length;
    nameEnd[i] = nameOffset;
  });

  const column = (values: number[]) => {
    const at = take(values.length * 4);
    new Uint32Array(out.buffer, out.byteOffset + at, values.length).set(values);
  };
  column(v4.lo);
  column(v4.place);
  column(v6.hi);
  column(v6.lo);
  column(v6.place);
  return out;
};

export const decodeIpCityTable = (input: Buffer): IpCityTable => {
  const buf =
    input.byteOffset % 4 === 0 ? input : Buffer.from(Uint8Array.from(input));
  if (buf.toString("latin1", 0, 4) !== MAGIC)
    throw new Error("ip-city: неизвестный формат файла");
  const headerLength = buf.readUInt32LE(4);
  const header = JSON.parse(buf.toString("utf8", 8, 8 + headerLength));
  let offset = align4(8 + headerLength);
  const view = <T>(
    Kind: { new (b: ArrayBufferLike, o: number, l: number): T },
    count: number,
    width: number,
  ) => {
    const at = offset;
    offset += align4(count * width);
    return new Kind(buf.buffer, buf.byteOffset + at, count);
  };
  const n = header.places;
  return {
    sources: header.sources,
    builtAt: header.builtAt,
    countries: header.countries,
    placeLat: view(Float32Array, n, 4),
    placeLon: view(Float32Array, n, 4),
    placeCountry: view(Uint16Array, n, 2),
    placeNameEnd: view(Uint32Array, n, 4),
    names: view(Uint8Array, header.namesLength, 1),
    v4Start: view(Uint32Array, header.v4, 4),
    v4Place: view(Uint32Array, header.v4, 4),
    v6Hi: view(Uint32Array, header.v6, 4),
    v6Lo: view(Uint32Array, header.v6, 4),
    v6Place: view(Uint32Array, header.v6, 4),
  };
};

const lastAtMost = (count: number, isAfter: (i: number) => boolean) => {
  let lo = 0;
  let hi = count;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (isAfter(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo - 1;
};

const decoder = new TextDecoder();

const placeAt = (table: IpCityTable, i: number): Place | null => {
  if (i === NONE) return null;
  const country = table.countries[table.placeCountry[i]];
  const start = i === 0 ? 0 : table.placeNameEnd[i - 1];
  const city = decoder.decode(
    table.names.subarray(start, table.placeNameEnd[i]),
  );
  if (!country || country === "ZZ" || !city) return null;
  return {
    country,
    city,
    lat: Math.round(table.placeLat[i] * 1e4) / 1e4,
    lon: Math.round(table.placeLon[i] * 1e4) / 1e4,
  };
};

export const lookupPlace = (
  table: IpCityTable,
  raw: string | null,
): Place | null => {
  const ip = parseIp(raw);
  if (!ip) return null;
  if (ip.kind === "v4") {
    const at = lastAtMost(
      table.v4Start.length,
      (i) => table.v4Start[i] > ip.value,
    );
    return at < 0 ? null : placeAt(table, table.v4Place[at]);
  }
  const at = lastAtMost(
    table.v6Hi.length,
    (i) =>
      table.v6Hi[i] > ip.hi ||
      (table.v6Hi[i] === ip.hi && table.v6Lo[i] > ip.lo),
  );
  return at < 0 ? null : placeAt(table, table.v6Place[at]);
};

let cached: IpCityTable | null | undefined;

export const loadIpCityTable = (
  file = IP_CITY_TABLE_PATH,
): IpCityTable | null => {
  if (cached !== undefined) return cached;
  try {
    cached = decodeIpCityTable(brotliDecompressSync(readFileSync(file)));
  } catch (error) {
    console.error(
      JSON.stringify({
        severity: "ERROR",
        type: "FirstCityTableLoad",
        message: String(error),
      }),
    );
    cached = null;
  }
  return cached;
};
