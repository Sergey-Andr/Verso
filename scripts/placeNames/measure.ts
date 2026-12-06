import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import OpenAI from "openai";
import { isNamesake, translateNames } from "../../src/app/api/translate/place/translateNames";
import { translateRegions } from "../../src/app/api/translate/place/translateRegions";
import { regionGenericWord } from "../../src/app/api/translate/place/checks";
import { soundSimilarity } from "../../src/app/api/translate/place/sound";
import type {
  AskModel,
  Locale,
  PlaceInput,
  Reference,
} from "../../src/app/api/translate/place/types";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const CAL = path.join(HERE, "calibration");
const REFERENCE = path.join(HERE, "..", "..", "src", "app", "api", "translate", "place", "reference.json");
const SEARCH = 10;
const REGION_GROUP = 5;

type Item = {
  id: number; name: string; lat: number; lon: number; fcode: string; cc: string; admin1: string;
  pop: number; trap_of?: string; truth: Partial<Record<Locale, string>>;
};
type Row = { id: number; name: string; cc: string; trap: boolean; truth: string; got: string; exact: boolean; near: boolean };

const reference: Reference = JSON.parse(readFileSync(REFERENCE, "utf8"));

const norm = (s: string) =>
  (s ?? "").trim().toLowerCase().replace(/\s*\(.*?\)/g, "").split(",")[0]
    .replace(/[ʼ’`]/g, "'").replace(/ё/g, "е").replace(/́/g, "").replace(/\s+/g, " ").trim();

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

const LATIN = /[A-Za-zÀ-ɏ]/;

const substitution = (row: Row, locale: Locale) => {
  if (LATIN.test(row.got) || row.near) return false;
  const famous = reference.famous[locale][row.got.toLowerCase()];
  if (famous && famous.split("|")[1] !== row.cc) return true;
  return soundSimilarity(row.name, row.got) < 0.5;
};

export const score = (rows: Row[], locale: Locale) => ({
  n: rows.length,
  exact: rows.filter((r) => r.exact).length,
  near: rows.filter((r) => r.near).length,
  substitutions: rows.filter((r) => substitution(r, locale)).length,
  trapSubstitutions: rows.filter((r) => r.trap && substitution(r, locale)).length,
  latin: rows.filter((r) => LATIN.test(r.got)).length,
});

let openai: OpenAI | null = null;
const spent = { plain: 0, namesake: 0 };
const ask: AskModel = async (messages, maxTokens) => {
  openai ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 5 });
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0,
    max_tokens: maxTokens,
    messages,
  });
  const total = (completion.usage?.prompt_tokens ?? 0) + (completion.usage?.completion_tokens ?? 0);
  spent[messages[0].content.startsWith("Name one place") ? "namesake" : "plain"] += total;
  return {
    text: completion.choices[0]?.message?.content ?? "",
    usage: {
      prompt: completion.usage?.prompt_tokens ?? 0,
      completion: completion.usage?.completion_tokens ?? 0,
    },
  };
};

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

const items: Item[] = JSON.parse(readFileSync(path.join(CAL, "set.json"), "utf8"));
if (!items.some((c) => c.id === 11300817))
  items.push({
    id: 11300817, name: "Odesa", lat: 54.50491, lon: 24.82078, fcode: "PPL", cc: "LT", admin1: "Vilnius",
    pop: 0, trap_of: "Odesa (UA)", truth: { uk: "Одеса", ru: "Одеса" },
  });

const NAMESAKE_SHARE = 0.0063;

const names = async (locale: Locale, batch: number) => {
  spent.plain = 0;
  spent.namesake = 0;
  let namesakeCount = 0;
  const pool = items.filter((c) => c.truth[locale]).sort((a, b) => a.cc.localeCompare(b.cc) || a.id - b.id);
  const rows: Row[] = [];
  const seconds: number[] = [];
  let tokens = 0;
  for (let i = 0; i < pool.length; i += SEARCH) {
    const search = pool.slice(i, i + SEARCH);
    const places: PlaceInput[] = search.map((c) => ({
      key: String(c.id), name: c.name, geonameId: c.id, countryCode: c.cc, admin: c.admin1,
      featureCode: c.fcode, population: c.pop || undefined,
    }));
    namesakeCount += places.filter((p) => isNamesake(p, reference)).length;
    const started = performance.now();
    const result = await translateNames(places, locale, reference, ask, batch);
    seconds.push((performance.now() - started) / 1000);
    tokens += result.usage.prompt + result.usage.completion;
    search.forEach((c, j) => {
      const truth = c.truth[locale] as string;
      const got = result.names[j] ?? c.name;
      const d = lev(norm(got), norm(truth));
      rows.push({ id: c.id, name: c.name, cc: c.cc, trap: !!c.trap_of, truth, got, exact: d === 0, near: d <= 1 });
    });
  }
  writeFileSync(path.join(CAL, `out_batch${batch}_${locale}.json`), JSON.stringify(rows, null, 1));
  const full = seconds.filter((_, i) => (i + 1) * SEARCH <= pool.length);
  return {
    locale, batch, ...score(rows, locale),
    tokensPerPlace: Math.round((tokens / rows.length) * 10) / 10,
    namesakes: namesakeCount,
    tokensPerPlainPlace: Math.round((spent.plain / (rows.length - namesakeCount)) * 10) / 10,
    tokensPerNamesake: Math.round((spent.namesake / namesakeCount) * 10) / 10,
    tokensPerPlaceWeighted:
      Math.round(
        ((spent.plain / (rows.length - namesakeCount)) * (1 - NAMESAKE_SHARE) +
          (spent.namesake / namesakeCount) * NAMESAKE_SHARE) * 10,
      ) / 10,
    secondsPerSearchMedian: Math.round(median(full) * 100) / 100,
    secondsPerSearchMax: Math.round(Math.max(...full) * 100) / 100,
  };
};

type RegionItem = { id: number; name: string; cc: string; truth: Partial<Record<Locale, string>> };

const regions = async (locale: Locale) => {
  const pool = (JSON.parse(readFileSync(path.join(CAL, "regions.json"), "utf8")) as RegionItem[])
    .filter((r) => r.truth[locale]);
  let tokens = 0;
  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < pool.length; i += REGION_GROUP) {
    const group = pool.slice(i, i + REGION_GROUP);
    const result = await translateRegions(
      group.map((r) => ({ id: r.id, name: r.name, countryCode: r.cc })), locale, reference, ask,
    );
    tokens += result.usage.prompt + result.usage.completion;
    group.forEach((r, j) => {
      const truth = r.truth[locale] as string;
      const got = result.names[j];
      const d = got ? lev(norm(got), norm(truth)) : 99;
      const word = regionGenericWord(r.cc, locale, reference);
      rows.push({
        id: r.id, name: r.name, cc: r.cc, truth, got, exact: d === 0, near: d <= 2, empty: !got,
        cityInstead: !!got && !!word && norm(truth).includes(word) && !norm(got).includes(word),
      });
    });
  }
  writeFileSync(path.join(CAL, `out_regions_${locale}.json`), JSON.stringify(rows, null, 1));
  const count = (key: string) => rows.filter((r) => r[key]).length;
  return {
    locale, n: rows.length, exact: count("exact"), near2: count("near"), leftLatin: count("empty"),
    cityInstead: count("cityInstead"), tokensPerRegion: Math.round((tokens / rows.length) * 10) / 10,
  };
};

const rescore = (file: string, locale: Locale) => {
  const rows = (JSON.parse(readFileSync(path.join(CAL, file), "utf8")) as Row[]).map((r) => ({
    ...r,
    near: lev(norm(r.got), norm(r.truth)) <= 1,
    exact: lev(norm(r.got), norm(r.truth)) === 0,
  }));
  return { file, ...score(rows, locale) };
};

const [mode, ...args] = process.argv.slice(2);
if (mode === "names")
  for (const spec of args) {
    const [locale, batch] = spec.split(":");
    console.log(JSON.stringify(await names(locale as Locale, Number(batch))));
  }
if (mode === "regions") for (const locale of args) console.log(JSON.stringify(await regions(locale as Locale)));
if (mode === "rescore")
  for (const file of args) console.log(JSON.stringify(rescore(file, file.match(/_(uk|ru)\.json$/)?.[1] as Locale)));
