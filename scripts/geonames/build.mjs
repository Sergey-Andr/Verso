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
  [13607655, "Ханжонківський — район Макіївки, колишній Совєтський"],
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

const TRANSLATE_MODEL = "gpt-4o-mini";
const TRANSLATE_LIMIT = 50;
const CYRILLIC = /^[Ѐ-ӿ' ’-]+$/;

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

const buildWikiNames = (altRows) => {
  const index = new Map();
  for (const row of altRows) {
    if (row[ALT.language] !== "link") continue;
    const url = row[ALT.name] ?? "";
    if (!url.startsWith("https://uk.wikipedia.org/wiki/")) continue;

    const title = decodeURIComponent(url.split("/wiki/")[1] ?? "")
      .replace(/_/g, " ")
      .replace(/\s*\([^)]*\)\s*$/, "")
      .trim();
    if (title && !index.has(row[ALT.geonameId]))
      index.set(row[ALT.geonameId], title);
  }
  return index;
};

const translateNames = async (cities) => {
  if (!process.env.OPENAI_API_KEY) {
    log("OPENAI_API_KEY не задан, перевод пропущен");
    return {};
  }
  if (cities.length > TRANSLATE_LIMIT)
    throw new Error(
      `к переводу заявлено ${cities.length} названий при пороге ${TRANSLATE_LIMIT}; проверьте отбор, прежде чем тратить запросы`,
    );

  const { default: OpenAI } = await import("openai");
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const payload = cities.map((city) => ({
    id: String(city.id),
    name: city.nameIntl,
    region: city.region,
  }));

  log(`запрашиваю у ${TRANSLATE_MODEL} названий: ${payload.length}`);
  const response = await openai.chat.completions.create({
    model: TRANSLATE_MODEL,
    temperature: 0,
    max_tokens: 40 * payload.length + 40,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `Ukrainian settlements. For every item in the input array return the current official Ukrainian name in Cyrillic. Answer with one JSON object containing exactly ${payload.length} keys — one per input id, no id omitted. Values are names only, no explanations.`,
      },
      { role: "user", content: JSON.stringify(payload) },
    ],
  });

  const parsed = JSON.parse(response.choices[0]?.message?.content ?? "{}");
  const accepted = {};
  for (const [id, name] of Object.entries(parsed)) {
    if (typeof name === "string" && CYRILLIC.test(name.trim()))
      accepted[id] = name.trim();
    else log(`ответ по id ${id} отклонён: «${name}» не кириллица`);
  }
  return accepted;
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
  const wiki = buildWikiNames(altRows);
  const cyrillic = (value) => (value && CYRILLIC.test(value) ? value : null);
  const ukName = (id) =>
    cyrillic(overrides[id]) ??
    cyrillic(uk.get(id)?.name) ??
    cyrillic(wiki.get(id));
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
      name: ukName(row[GEONAME.id]) ?? row[GEONAME.name],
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
  const fromWiki = cities.filter(
    (city) =>
      !cyrillic(overrides[city.id]) &&
      !cyrillic(uk.get(String(city.id))?.name) &&
      cyrillic(wiki.get(String(city.id))),
  );
  const translated = await translateNames(
    cities.filter((city) => !ukName(String(city.id))),
  );

  if (Object.keys(translated).length) {
    const merged = { ...overrides, ...translated };
    await writeFile(
      OVERRIDES_PATH,
      `${JSON.stringify(merged, null, 2)}\n`,
      "utf8",
    );
    for (const city of cities) {
      const name = translated[String(city.id)];
      if (name) city.name = name;
    }
    cities.sort(
      (a, b) =>
        b.population - a.population || a.name.localeCompare(b.name, "uk"),
    );
  }

  const withoutUk = cities.filter(
    (city) => !ukName(String(city.id)) && !translated[city.id],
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
  if (fromWiki.length)
    log(
      `название взято по ссылке на украинскую Вікіпедію: ${fromWiki
        .map((city) => city.name)
        .join(", ")}`,
    );
  if (Object.keys(translated).length)
    log(
      `переведено моделью и записано в ${OVERRIDES_PATH}: ${Object.values(translated).join(", ")}`,
    );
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
