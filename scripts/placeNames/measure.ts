import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import OpenAI from "openai";
import { translatePlace } from "../../src/app/api/translate/place/translatePlace.ts";
import { NAME_SCHEMA } from "../../src/app/api/translate/place/prompt.ts";
import type {
  AskModel,
  Locale,
  PlaceInput,
  Reference,
} from "../../src/app/api/translate/place/types.ts";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SET = path.join(HERE, "calibration", "set.json");
const REFERENCE = path.join(HERE, "..", "..", "src", "app", "api", "translate", "place", "reference.json");
const CONCURRENCY = 8;

const COUNTRY_RU: Record<string, string> = {
  LT: "Литва", PL: "Польша", DE: "Германия", CZ: "Чехия", LV: "Латвия", MD: "Молдова", RO: "Румыния",
  GE: "Грузия", FR: "Франция", IT: "Италия", ES: "Испания", GB: "Великобритания", TR: "Турция",
  SK: "Словакия", HU: "Венгрия", BG: "Болгария", AT: "Австрия", NL: "Нидерланды", US: "США",
};

type Item = {
  id: number; name: string; lat: number; lon: number; fcode: string; cc: string; admin1: string;
  pop: number; trap_of?: string; truth: Partial<Record<Locale, string>>; country_uk: string;
};

const norm = (s: string) =>
  (s ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s*\(.*?\)/g, "")
    .split(",")[0]
    .replace(/[ʼ’`]/g, "'")
    .replace(/ё/g, "е")
    .replace(/́/g, "")
    .trim();

const lev = (a: string, b: string) => {
  const x = [...a];
  const y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= y.length; j += 1)
      cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)));
    prev = cur;
  }
  return prev[y.length];
};

const items: Item[] = JSON.parse(readFileSync(SET, "utf8"));
if (!items.some((c) => c.id === 11300817))
  items.push({
    id: 11300817, name: "Odesa", lat: 54.50491, lon: 24.82078, fcode: "PPL", cc: "LT", admin1: "Vilnius",
    pop: 0, trap_of: "Odesa (UA)", truth: { uk: "Одеса", ru: "Одеса" }, country_uk: "Литва",
  });
const reference: Reference = JSON.parse(readFileSync(REFERENCE, "utf8"));
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 5 });
const ask: AskModel = async (messages) => {
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0,
    max_tokens: 200,
    messages,
    response_format: { type: "json_schema", json_schema: { name: "place_name", schema: NAME_SCHEMA as any, strict: true } },
  });
  return completion.choices[0]?.message?.content ?? "";
};

const run = async (locale: Locale) => {
  const rows: Record<string, unknown>[] = [];
  const outcomes: Record<string, number> = {};
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const c = items[next];
      next += 1;
      const truth = c.truth[locale];
      if (!truth) continue;
      const place: PlaceInput = {
        key: String(c.id), name: c.name, lat: c.lat, lon: c.lon, geonameId: c.id, countryCode: c.cc,
        country: locale === "uk" ? c.country_uk : COUNTRY_RU[c.cc], admin: c.admin1,
        featureCode: c.fcode, population: c.pop || undefined, pointIsPlace: true,
      };
      const outcome = await translatePlace(place, locale, reference, ask);
      outcomes[outcome.kind] = (outcomes[outcome.kind] ?? 0) + 1;
      const got = outcome.kind === "source" ? c.name : outcome.name;
      const d = lev(norm(got), norm(truth));
      rows.push({
        id: c.id, name: c.name, cc: c.cc, trap: !!c.trap_of, truth, got, outcome: outcome.kind,
        exact: d === 0, near: d <= 1, far: d > Math.max(2, Math.floor(norm(truth).length / 2)),
      });
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  writeFileSync(path.join(HERE, "calibration", `out_shipped_${locale}.json`), JSON.stringify(rows, null, 1));
  const count = (list: Record<string, unknown>[], key: string) => list.filter((r) => r[key]).length;
  const traps = rows.filter((r) => r.trap);
  process.stdout.write(
    `${locale}: n=${rows.length} exact=${count(rows, "exact")} near=${count(rows, "near")} far=${count(rows, "far")}` +
      ` | traps n=${traps.length} exact=${count(traps, "exact")} far=${count(traps, "far")} | ${JSON.stringify(outcomes)}\n`,
  );
};

const locales = (process.argv.slice(2).length ? process.argv.slice(2) : ["uk", "ru"]) as Locale[];
for (const locale of locales) await run(locale);
