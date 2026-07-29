import { writeFile, mkdir, readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import path from "node:path";

const BASE = "https://download.geonames.org/export/dump";
const COUNTRY = "UA";
const DEFAULT_LIMIT = 200;
const DEFAULT_OUT = path.join("public", "cities.json");
const OVERRIDES_PATH = path.join("scripts", "geonames", "names.uk.json");

const SETTLEMENT_CODES = new Set([
  "PPL",
  "PPLC",
  "PPLA",
  "PPLA2",
  "PPLA3",
  "PPLA4",
  "PPLA5",
]);

const EXCLUDED_IDS = new Map([
  [711874, "Богунія — район Житомира"],
  [9983718, "Черемушки — район Одеси"],
  [712631, "Біличі — місцевість Києва"],
  [701643, "Масани — район Чернігова"],
  [13589474, "Саперна Слобідка — місцевість Києва"],
]);

const GEONAME = {
  id: 0,
  name: 1,
  lat: 4,
  lon: 5,
  featureClass: 6,
  featureCode: 7,
  admin1: 10,
  admin2: 11,
  population: 14,
  modified: 18,
};

const ALT = {
  geonameId: 1,
  language: 2,
  name: 3,
  isPreferred: 4,
  isShort: 5,
  isColloquial: 6,
  isHistoric: 7,
};

const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const log = (...parts) => console.log("[geonames]", ...parts);

const download = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ответил ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
};

const findEocd = (buf) => {
  for (let i = buf.length - 22; i >= 0; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i;
  }
  throw new Error("не найден конец центрального каталога zip");
};

const inflateLocal = (buf, localOffset, method, compressedSize) => {
  if (buf.readUInt32LE(localOffset) !== 0x04034b50)
    throw new Error("повреждён локальный заголовок zip");

  const nameLength = buf.readUInt16LE(localOffset + 26);
  const extraLength = buf.readUInt16LE(localOffset + 28);
  const start = localOffset + 30 + nameLength + extraLength;
  const body = buf.subarray(start, start + compressedSize);

  if (method === 0) return body;
  if (method === 8) return inflateRawSync(body);
  throw new Error(`неизвестный метод сжатия zip: ${method}`);
};

const readZipEntry = (buf, entryName) => {
  const eocd = findEocd(buf);
  const entries = buf.readUInt16LE(eocd + 10);
  let offset = buf.readUInt32LE(eocd + 16);

  for (let i = 0; i < entries; i += 1) {
    if (buf.readUInt32LE(offset) !== 0x02014b50)
      throw new Error("повреждён центральный каталог zip");

    const method = buf.readUInt16LE(offset + 10);
    const compressedSize = buf.readUInt32LE(offset + 20);
    const nameLength = buf.readUInt16LE(offset + 28);
    const extraLength = buf.readUInt16LE(offset + 30);
    const commentLength = buf.readUInt16LE(offset + 32);
    const localOffset = buf.readUInt32LE(offset + 42);
    const name = buf.toString("utf8", offset + 46, offset + 46 + nameLength);

    if (name === entryName)
      return inflateLocal(buf, localOffset, method, compressedSize);

    offset += 46 + nameLength + extraLength + commentLength;
  }

  throw new Error(`в архиве нет записи ${entryName}`);
};

const readOverrides = async () => {
  try {
    return JSON.parse(await readFile(OVERRIDES_PATH, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw new Error(`не удалось прочитать ${OVERRIDES_PATH}: ${error.message}`);
  }
};

const rows = (text) =>
  text
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split("\t"));

const buildLocalNames = (altRows, languages) => {
  const byLanguage = new Map(languages.map((lang) => [lang, new Map()]));
  const rank = (candidate) =>
    (candidate.preferred ? 2 : 0) + (candidate.short ? 0 : 1);

  for (const row of altRows) {
    const lang = row[ALT.language];
    const target = byLanguage.get(lang);
    if (!target) continue;
    if (row[ALT.isHistoric] === "1" || row[ALT.isColloquial] === "1") continue;

    const id = row[ALT.geonameId];
    const candidate = {
      name: row[ALT.name],
      preferred: row[ALT.isPreferred] === "1",
      short: row[ALT.isShort] === "1",
    };
    const current = target.get(id);
    if (!current || rank(candidate) > rank(current)) target.set(id, candidate);
  }

  return byLanguage;
};

const buildAdminIndex = (codeRows, localNames) => {
  const index = new Map();
  for (const row of codeRows) {
    const [code, name, , geonameId] = row;
    if (!code?.startsWith(`${COUNTRY}.`)) continue;
    index.set(code, {
      name: localNames.get(geonameId)?.name ?? name,
      geonameId,
    });
  }
  return index;
};

const main = async () => {
  const limit = Number(arg("limit", DEFAULT_LIMIT));
  const out = arg("out", DEFAULT_OUT);
  if (!Number.isInteger(limit) || limit <= 0)
    throw new Error(
      `--limit должен быть целым положительным, получено «${arg("limit")}»`,
    );

  log(`скачиваю дампы по стране ${COUNTRY}`);
  const [countryZip, altZip, admin1Txt, admin2Txt] = await Promise.all([
    download(`${BASE}/${COUNTRY}.zip`),
    download(`${BASE}/alternatenames/${COUNTRY}.zip`),
    download(`${BASE}/admin1CodesASCII.txt`).then((b) => b.toString("utf8")),
    download(`${BASE}/admin2Codes.txt`).then((b) => b.toString("utf8")),
  ]);

  const places = rows(
    readZipEntry(countryZip, `${COUNTRY}.txt`).toString("utf8"),
  );
  const altRows = rows(readZipEntry(altZip, `${COUNTRY}.txt`).toString("utf8"));
  log(
    `в дампе ${places.length} объектов, альтернативных названий ${altRows.length}`,
  );

  const overrides = await readOverrides();
  const localNames = buildLocalNames(altRows, ["uk", "ru"]);
  const uk = localNames.get("uk");
  const ru = localNames.get("ru");
  const admin1 = buildAdminIndex(rows(admin1Txt), uk);
  const admin2 = buildAdminIndex(rows(admin2Txt), uk);

  const populated = places
    .filter(
      (row) =>
        row[GEONAME.featureClass] === "P" &&
        SETTLEMENT_CODES.has(row[GEONAME.featureCode]) &&
        !EXCLUDED_IDS.has(Number(row[GEONAME.id])),
    )
    .map((row) => ({
      id: Number(row[GEONAME.id]),
      name:
        overrides[row[GEONAME.id]] ??
        uk.get(row[GEONAME.id])?.name ??
        row[GEONAME.name],
      nameRu: ru.get(row[GEONAME.id])?.name ?? null,
      nameIntl: row[GEONAME.name],
      region: admin1.get(`${COUNTRY}.${row[GEONAME.admin1]}`)?.name ?? null,
      district:
        admin2.get(`${COUNTRY}.${row[GEONAME.admin1]}.${row[GEONAME.admin2]}`)
          ?.name ?? null,
      lat: row[GEONAME.lat],
      lon: row[GEONAME.lon],
      population: Number(row[GEONAME.population]) || 0,
      featureCode: row[GEONAME.featureCode],
      modified: row[GEONAME.modified],
    }))
    .sort(
      (a, b) =>
        b.population - a.population || a.name.localeCompare(b.name, "uk"),
    );

  const cities = populated.slice(0, limit);
  const withoutUk = cities.filter(
    (city) => !uk.get(String(city.id)) && !overrides[city.id],
  );
  const withoutRegion = cities.filter((city) => !city.region).length;

  const payload = {
    source: `${BASE}/${COUNTRY}.zip`,
    builtAt: new Date().toISOString().slice(0, 10),
    country: COUNTRY,
    limit,
    populatedPlaces: populated.length,
    cities,
  };

  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  log(`населённых пунктов после отбора: ${populated.length}`);
  log(
    `отобрано ${cities.length}, наименьшее население ${cities.at(-1)?.population}`,
  );
  log(`исключено вручную: ${EXCLUDED_IDS.size}, без области: ${withoutRegion}`);
  if (withoutUk.length) {
    log(
      `без украинского названия ${withoutUk.length}: ${withoutUk
        .map((city) => `${city.name} (${city.id})`)
        .join(", ")}`,
    );
    log(`закрыть пробел можно, дописав их в ${OVERRIDES_PATH}`);
  }
  log(`записано ${out}`);
};

main().catch((error) => {
  console.error("[geonames] сборка не удалась:", error.message);
  process.exit(1);
});
