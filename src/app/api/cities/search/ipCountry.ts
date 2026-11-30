import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { parseIp } from "@/app/api/cities/search/ipAddress";

type Table = {
  countries: string[];
  v4Start: Uint32Array;
  v4Country: Uint8Array;
  v6Hi: Uint32Array;
  v6Lo: Uint32Array;
  v6Country: Uint8Array;
};

const TABLE_PATH = path.join(process.cwd(), "data", "city-search", "ip-country.json.gz");

const u32 = (base64: string) => {
  const bytes = Buffer.from(base64, "base64");
  return new Uint32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
};
const u8 = (base64: string) => new Uint8Array(Buffer.from(base64, "base64"));

let cached: Table | null | undefined;

export const loadIpTable = (file = TABLE_PATH): Table | null => {
  if (cached !== undefined) return cached;
  try {
    const raw = JSON.parse(gunzipSync(readFileSync(file)).toString("utf8"));
    cached = {
      countries: raw.countries,
      v4Start: u32(raw.v4Start),
      v4Country: u8(raw.v4Country),
      v6Hi: u32(raw.v6Hi),
      v6Lo: u32(raw.v6Lo),
      v6Country: u8(raw.v6Country),
    };
  } catch (error) {
    console.error(
      JSON.stringify({
        severity: "ERROR",
        route: "/api/cities/search",
        type: "IpTableLoad",
        message: String(error),
      }),
    );
    cached = null;
  }
  return cached;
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

const usable = (code: string | undefined) => (code && code !== "ZZ" ? code : null);

export const countryByIp = (table: Table, raw: string | null): string | null => {
  const ip = parseIp(raw);
  if (!ip) return null;
  if (ip.kind === "v4") {
    const at = lastAtMost(table.v4Start.length, (i) => table.v4Start[i] > ip.value);
    return at < 0 ? null : usable(table.countries[table.v4Country[at]]);
  }
  const at = lastAtMost(
    table.v6Hi.length,
    (i) => table.v6Hi[i] > ip.hi || (table.v6Hi[i] === ip.hi && table.v6Lo[i] > ip.lo),
  );
  return at < 0 ? null : usable(table.countries[table.v6Country[at]]);
};
