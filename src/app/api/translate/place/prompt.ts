import type { ChatMessage, Locale, PlaceInput, Reference, RegionInput } from "./types";

const NAMES: Record<Locale, string> = {
  uk: "Name each place in Ukrainian for a weather site. Line: id|name|country|region|type|population. Each is one specific place, often small, sharing a name with a famous place it is NOT. Use an established Ukrainian name only if this exact place has one; otherwise transcribe its local name by local pronunciation with Ukrainian conventions for that language. Never translate word meanings. Examples: Moscow, US-Idaho → Москоу; Lisbon, US-Ohio → Лісбон; East Chicago, US → Іст-Чикаго; Lake Catherine, US → Лейк-Катерин; Kėdainiai, LT → Кедайняй; Gătaia, RO → Гетая. Reply one line per item: id=name. Bare name only.",
  ru: "Name each place in Russian for a weather site. Line: id|name|country|region|type|population. Each is one specific place, often small, sharing a name with a famous place it is NOT. Use an established Russian name only if this exact place has one; otherwise transcribe its local name by local pronunciation with Russian conventions for that language. Never translate word meanings. Examples: Moscow, US-Idaho → Москоу; Lisbon, US-Ohio → Лисбон; East Chicago, US → Ист-Чикаго; Lake Catherine, US → Лейк-Кэтрин; Kėdainiai, LT → Кедайняй; Gătaia, RO → Гэтая. Reply one line per item: id=name. Bare name only.",
};

const NAMESAKE: Record<Locale, string> = {
  uk: "Name one place in Ukrainian for a weather site. It shares its name with a famous city in another country but is a different, usually small place. Transcribe how its own locals pronounce the name, with Ukrainian conventions; English-speaking places by English pronunciation. Use the famous city's Ukrainian name only if locals pronounce this place's name the same way. Examples: Moscow, Idaho, US → Москоу; Athens, Georgia, US → Атенс; Lisbon, Ohio, US → Лісбон. Reply with the bare name only.",
  ru: "Name one place in Russian for a weather site. It shares its name with a famous city in another country but is a different, usually small place. Transcribe how its own locals pronounce the name, with Russian conventions; English-speaking places by English pronunciation. Use the famous city's Russian name only if locals pronounce this place's name the same way. Examples: Moscow, Idaho, US → Москоу; Athens, Georgia, US → Атенс; Lisbon, Ohio, US → Лисбон. Reply with the bare name only.",
};

const REGIONS: Record<Locale, string> = {
  uk: "Translate first-level administrative regions into Ukrainian for a weather site. Line: id|region name|country. These are regions, never cities, even when the name equals a city's name. Give the region's name as Ukrainian sources write it, with the generic word of that country's regions (повіт, воєводство, край, район, область, штат…), in the same form as the country's examples. Examples: Kaunas, LT → Каунаський повіт; Masovian, PL → Мазовецьке воєводство; Bavaria, DE → Баварія; Texas, US → Техас. Reply one line per item: id=name.",
  ru: "Translate first-level administrative regions into Russian for a weather site. Line: id|region name|country. These are regions, never cities, even when the name equals a city's name. Give the region's name as Russian sources write it, with the generic word of that country's regions (уезд, воеводство, край, район, область, штат…), in the same form as the country's examples. Examples: Kaunas, LT → Каунасский уезд; Masovian, PL → Мазовецкое воеводство; Bavaria, DE → Бавария; Texas, US → Техас. Reply one line per item: id=name.",
};

const KIND: Record<string, string> = {
  PPLC: "capital",
  PPLA: "region capital",
  PPLA2: "district centre",
};

export const REGION_EXAMPLES = 3;

const clean = (value?: string | number | null) =>
  String(value ?? "").replace(/[|\n\r]/g, " ").trim();

export const placeLine = (id: number, place: PlaceInput): string =>
  [
    id,
    clean(place.name),
    clean(place.countryCode),
    clean(place.admin),
    KIND[place.featureCode ?? ""] ?? "place",
    clean(place.population || ""),
  ].join("|");

export const namesPrompt = (
  places: PlaceInput[],
  locale: Locale,
  notes: (string | null)[] = [],
): ChatMessage[] => [
  { role: "system", content: NAMES[locale] },
  {
    role: "user",
    content:
      "Places:\n" +
      places
        .map((place, i) => placeLine(i, place) + (notes[i] ? `|${notes[i]}` : ""))
        .join("\n"),
  },
];

export const NAMESAKE_EXAMPLES = 10;

export const namesakePrompt = (
  place: PlaceInput,
  locale: Locale,
  reference: Reference,
): ChatMessage[] => {
  const column = locale === "uk" ? 1 : 2;
  const rows = (place.countryCode ? reference.examples[place.countryCode] ?? [] : [])
    .filter((row) => row[0] !== place.name)
    .slice(0, NAMESAKE_EXAMPLES);
  const conventions = rows.length
    ? `Other places of ${place.countryCode}: ${rows.map((row) => `${row[0]} → ${row[column]}`).join("; ")}\n`
    : "";
  return namesakeMessages(place, locale, conventions);
};

const namesakeMessages = (place: PlaceInput, locale: Locale, conventions: string): ChatMessage[] => [
  { role: "system", content: NAMESAKE[locale] },
  {
    role: "user",
    content: conventions + [
      clean(place.name),
      clean(place.countryCode),
      clean(place.admin),
      KIND[place.featureCode ?? ""] ?? "place",
      clean(place.population || ""),
    ].join("|"),
  },
];

export const regionsPrompt = (
  regions: RegionInput[],
  locale: Locale,
  reference: Reference,
  notes: (string | null)[] = [],
): ChatMessage[] => {
  const column = locale === "uk" ? 1 : 2;
  const countries = [...new Set(regions.map((r) => r.countryCode).filter(Boolean))].sort();
  const conventions = countries
    .map((cc) => {
      const rows = (reference.regionExamples[cc as string] ?? [])
        .filter((row) => !regions.some((r) => r.name === row[0]))
        .slice(0, REGION_EXAMPLES);
      return rows.length
        ? `${cc} regions: ${rows.map((row) => `${row[0]} → ${row[column]}`).join("; ")}`
        : null;
    })
    .filter(Boolean);
  return [
    { role: "system", content: REGIONS[locale] },
    {
      role: "user",
      content:
        (conventions.length ? `Conventions (other regions):\n${conventions.join("\n")}\n` : "") +
        "Regions:\n" +
        regions
          .map(
            (r, i) =>
              `${i}|${clean(r.name)}|${clean(r.countryCode)}` + (notes[i] ? `|${notes[i]}` : ""),
          )
          .join("\n"),
    },
  ];
};

const valueOf = (raw: string): string => {
  const arrow = raw.split(/→|->/);
  const value = arrow.length > 1 ? arrow[arrow.length - 1] : raw.split("|")[0];
  return stripAccents(value.replace(/[;.,]+\s*$/, "")).trim();
};

export const parseLines = (text: string): Map<number, string> => {
  const out = new Map<number, string>();
  for (const line of (text ?? "").split(/\r?\n|;\s*(?=\d+\s*(?:=|:|→|->|\|))/)) {
    const m = line.match(/^\s*(\d+)\s*(?:=|:|→|->|\.|\)|\|)\s*(.+?)\s*$/);
    if (m) out.set(Number(m[1]), valueOf(m[2]));
  }
  return out;
};

export const stripAccents = (text: string): string =>
  text.normalize("NFC").replace(/[\u0301\u0300]/g, "");

export const bareAnswer = (text: string): string =>
  stripAccents((text ?? "").split(/\r?\n/)[0].replace(/^["«]|["»]$/g, "")).trim();
