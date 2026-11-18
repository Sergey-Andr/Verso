import { mkdir, writeFile } from "node:fs/promises";
import { gunzipSync, gzipSync } from "node:zlib";
import path from "node:path";
import { download } from "../geonames/zip.mjs";
import { parseIp } from "@/app/api/cities/search/ipAddress";

const OUT = path.join("data", "city-search", "ip-country.json.gz");

const monthsBack = (n: number) => {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - n);
  return d.toISOString().slice(0, 7);
};

const fetchCsv = async () => {
  for (const back of [0, 1]) {
    const url = `https://download.db-ip.com/free/dbip-country-lite-${monthsBack(back)}.csv.gz`;
    try {
      console.log(`[ip-country] загружаю ${url}`);
      return { url, text: gunzipSync(await download(url)).toString("utf8") };
    } catch (error) {
      console.log(`[ip-country] ${url}: ${String(error)}`);
    }
  }
  throw new Error("DB-IP не отдал ни текущий, ни прошлый месяц");
};

const toBase64 = (array: Uint32Array | Uint8Array) =>
  Buffer.from(array.buffer, array.byteOffset, array.byteLength).toString("base64");

const main = async () => {
  const { url, text } = await fetchCsv();
  const countries: string[] = [];
  const codeIndex = new Map<string, number>();
  const indexOf = (code: string) => {
    if (!codeIndex.has(code)) {
      codeIndex.set(code, countries.length);
      countries.push(code);
    }
    return codeIndex.get(code)!;
  };

  const v4: [number, number][] = [];
  const v6: [number, number, number][] = [];
  for (const line of text.split("\n")) {
    if (!line) continue;
    const [start, , code] = line.split(",");
    const ip = parseIp(start);
    if (!ip) continue;
    const c = indexOf(code.trim());
    if (ip.kind === "v4") {
      if (v4.at(-1)?.[1] !== c) v4.push([ip.value, c]);
    } else {
      const last = v6.at(-1);
      if (last && last[0] === ip.hi && last[1] === ip.lo) continue;
      if (last?.[2] !== c) v6.push([ip.hi, ip.lo, c]);
    }
  }

  const payload = {
    source: url,
    builtAt: new Date().toISOString().slice(0, 10),
    countries,
    v4Start: toBase64(Uint32Array.from(v4.map((r) => r[0]))),
    v4Country: toBase64(Uint8Array.from(v4.map((r) => r[1]))),
    v6Hi: toBase64(Uint32Array.from(v6.map((r) => r[0]))),
    v6Lo: toBase64(Uint32Array.from(v6.map((r) => r[1]))),
    v6Country: toBase64(Uint8Array.from(v6.map((r) => r[2]))),
  };
  const gz = gzipSync(JSON.stringify(payload), { level: 9 });
  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, gz);
  console.log(
    `[ip-country] стран ${countries.length}, диапазонов IPv4 ${v4.length}, IPv6 ${v6.length}, файл ${(gz.length / 1048576).toFixed(1)} МБ`,
  );
};

await main();
