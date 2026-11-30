import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { brotliCompressSync, constants, createGunzip } from "node:zlib";
import path from "node:path";
import {
  createIpCityTableBuilder,
  IP_CITY_TABLE_PATH,
  type Family,
  type Place,
  type PlaceRange,
} from "@/middleware/firstCity/ipCityTable";
import {
  createMerger,
  dbIpRow,
  geoLiteBlockRow,
  geoLiteLocationRow,
  type GeoLiteCity,
} from "./sources.ts";
import { linesOf, readZipEntryEndingWith } from "./zip.ts";

const GEOLITE_URL =
  "https://download.maxmind.com/geoip/databases/GeoLite2-City-CSV/download?suffix=zip";

const secret = (env: string, file: string) => {
  if (process.env[env]) return process.env[env]!.trim();
  const p = path.join("/run/secrets", file);
  return existsSync(p) ? readFileSync(p, "utf8").trim() : "";
};

const monthsBack = (n: number) => {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - n);
  return d.toISOString().slice(0, 7);
};

const interned = new Map<string, Place>();
const intern = (p: Place) => {
  const key = `${p.country}|${p.city}|${p.lat}|${p.lon}`;
  const found = interned.get(key);
  if (found) return found;
  interned.set(key, p);
  return p;
};

const loadGeoLite = async (): Promise<{
  source: string | null;
  v4: PlaceRange[];
  v6: PlaceRange[];
}> => {
  const accountId = secret("MAXMIND_ACCOUNT_ID", "maxmind_account_id");
  const licenseKey = secret("MAXMIND_LICENSE_KEY", "maxmind_license_key");
  const empty = { source: null, v4: [], v6: [] };
  if (!accountId || !licenseKey) {
    console.warn(
      "[ip-city] нет MAXMIND_ACCOUNT_ID/MAXMIND_LICENSE_KEY: таблица соберётся только из DB-IP Lite, точность до города ниже",
    );
    return empty;
  }
  try {
    console.log("[ip-city] загружаю GeoLite2 City CSV");
    const auth = Buffer.from(`${accountId}:${licenseKey}`).toString("base64");
    const res = await fetch(GEOLITE_URL, {
      headers: { Authorization: `Basic ${auth}` },
    });
    if (!res.ok) throw new Error(`MaxMind ответил ${res.status}`);
    const zip = Buffer.from(await res.arrayBuffer());

    const cities = new Map<string, GeoLiteCity>();
    let skipHeader = true;
    for (const line of linesOf(
      readZipEntryEndingWith(zip, "GeoLite2-City-Locations-en.csv"),
    )) {
      if (skipHeader) {
        skipHeader = false;
        continue;
      }
      const row = geoLiteLocationRow(line);
      if (row) cities.set(row[0], row[1]);
    }

    const blocks = (file: string, family: Family) => {
      const out: PlaceRange[] = [];
      let first = true;
      for (const line of linesOf(readZipEntryEndingWith(zip, file))) {
        if (first) {
          first = false;
          continue;
        }
        const row = geoLiteBlockRow(line, cities);
        if (row && row.family === family)
          out.push({ ...row.range, place: intern(row.range.place) });
      }
      return out.sort((a, b) =>
        a.start < b.start ? -1 : a.start > b.start ? 1 : 0,
      );
    };
    const v4 = blocks("GeoLite2-City-Blocks-IPv4.csv", "v4");
    const v6 = blocks("GeoLite2-City-Blocks-IPv6.csv", "v6");
    console.log(
      `[ip-city] GeoLite2: городов ${cities.size}, сетей с городом IPv4 ${v4.length}, IPv6 ${v6.length}`,
    );
    return { source: "GeoLite2 City (MaxMind)", v4, v6 };
  } catch (error) {
    console.error(
      `[ip-city] GeoLite2 не загрузился (${String(error)}): таблица соберётся только из DB-IP Lite`,
    );
    return empty;
  }
};

const openDbIp = async () => {
  for (const back of [0, 1]) {
    const url = `https://download.db-ip.com/free/dbip-city-lite-${monthsBack(back)}.csv.gz`;
    console.log(`[ip-city] загружаю ${url}`);
    const res = await fetch(url);
    if (res.ok && res.body) return { url, body: res.body };
    console.log(`[ip-city] ${url}: ${res.status}`);
  }
  throw new Error("DB-IP не отдал ни текущий, ни прошлый месяц");
};

const main = async () => {
  const geoLite = await loadGeoLite();
  const { url, body } = await openDbIp();
  const builder = createIpCityTableBuilder();

  let family: Family = "v4";
  let merger = createMerger(geoLite.v4, (r) => builder.add("v4", r));
  const lines = createInterface({
    input: Readable.fromWeb(body as never).pipe(createGunzip()),
    crlfDelay: Infinity,
  });
  for await (const line of lines) {
    if (!line) continue;
    const row = dbIpRow(line);
    if (!row) continue;
    if (row.family !== family) {
      merger.finish();
      family = row.family;
      merger = createMerger(geoLite.v6, (r) => builder.add("v6", r));
    }
    merger.fallback({ ...row.range, place: intern(row.range.place) });
  }
  merger.finish();
  if (family === "v4") {
    const v6 = createMerger(geoLite.v6, (r) => builder.add("v6", r));
    v6.finish();
  }

  const sources = [
    ...(geoLite.source ? [geoLite.source] : []),
    `DB-IP IP to City Lite (${url})`,
  ];
  const raw = builder.encode(sources, new Date().toISOString().slice(0, 10));
  const packed = brotliCompressSync(raw, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: 9,
      [constants.BROTLI_PARAM_SIZE_HINT]: raw.length,
    },
  });
  await mkdir(path.dirname(IP_CITY_TABLE_PATH), { recursive: true });
  await writeFile(IP_CITY_TABLE_PATH, packed);
  console.log(
    `[ip-city] источники: ${sources.join("; ")}; мест ${interned.size}, в памяти ${(raw.length / 1048576).toFixed(1)} МБ, файл ${(packed.length / 1048576).toFixed(1)} МБ`,
  );
};

await main();
