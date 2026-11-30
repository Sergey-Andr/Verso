import type { ChatMessage, Locale, PlaceInput, Reference } from "./types";

const RULES: Record<Locale, string> = {
  uk: `You write the name of one specific populated place in Ukrainian for a weather website.
Each item is a concrete place identified by its GeoNames id and coordinates. It is often a small village or town that merely shares its name with a famous place elsewhere; it is never that famous place.

How to produce the name:
1. If this exact place (this country, these coordinates) has a name established in Ukrainian usage — capitals, large cities, places with their own Ukrainian Wikipedia article — use that name.
2. Otherwise transcribe the place's own local-language name into Ukrainian Cyrillic the way Ukrainian geographic practice does: by how locals pronounce it, using the conventions for that source language. Do not translate the meaning of the words. Do not borrow the Ukrainian name of a different, better-known place, even when the spelling is identical.
3. English-speaking countries: transcribe by English pronunciation. A town named after a European city is transcribed as the town is pronounced, not given the European city's Ukrainian name, unless the pronunciation matches.
4. Return the bare name: no region, country or clarification in brackets.

Examples (these places are not in the request):
- Moscow, Idaho, United States → Москоу
- Lisbon, Ohio, United States → Лісбон
- Athens, Georgia, United States → Атенс
- Utena, Lithuania → Утена
- Ukmergė, Lithuania → Укмерге
- Gniezno, Poland → Гнезно
- Zugdidi, Georgia → Зугдіді`,
  ru: `You write the name of one specific populated place in Russian for a weather website.
Each item is a concrete place identified by its GeoNames id and coordinates. It is often a small village or town that merely shares its name with a famous place elsewhere; it is never that famous place.

How to produce the name:
1. If this exact place (this country, these coordinates) has a name established in Russian usage — capitals, large cities, places with their own Russian Wikipedia article — use that name.
2. Otherwise transcribe the place's own local-language name into Russian Cyrillic the way Russian geographic practice does: by how locals pronounce it, using the conventions for that source language. Do not translate the meaning of the words. Do not borrow the Russian name of a different, better-known place, even when the spelling is identical.
3. English-speaking countries: transcribe by English pronunciation. A town named after a European city is transcribed as the town is pronounced, not given the European city's Russian name, unless the pronunciation matches.
4. Return the bare name: no region, country or clarification in brackets.

Examples (these places are not in the request):
- Moscow, Idaho, United States → Москоу
- Lisbon, Ohio, United States → Лисбон
- Athens, Georgia, United States → Атенс
- Utena, Lithuania → Утена
- Ukmergė, Lithuania → Укмерге
- Gniezno, Poland → Гнезно
- Zugdidi, Georgia → Зугдиди`,
};

const KIND: Record<string, string> = {
  PPLC: "capital",
  PPLA: "regional capital",
  PPLA2: "district centre",
};

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

export const countryInEnglish = (code?: string): string | null => {
  if (!code) return null;
  try {
    return regionNames.of(code.toUpperCase()) ?? null;
  } catch {
    return null;
  }
};

const round4 = (value: number) => Math.round(value * 10_000) / 10_000;

export const describePlace = (place: PlaceInput) => ({
  id: "0",
  geonames_id: place.geonameId ?? null,
  name: place.name,
  country: place.country || countryInEnglish(place.countryCode),
  region: place.admin || null,
  ...(place.pointIsPlace ? { lat: round4(place.lat), lon: round4(place.lon) } : {}),
  kind: KIND[place.featureCode ?? ""] ?? "settlement",
  population: place.population || null,
});

export const promptFor = (
  place: PlaceInput,
  locale: Locale,
  reference: Reference,
): ChatMessage[] => {
  const examples = place.countryCode ? reference.examples[place.countryCode] ?? [] : [];
  const column = locale === "uk" ? 1 : 2;
  const conventions = examples.length
    ? "How other places in the same country are written (reference for the conventions only, " +
      "these are different places):\n" +
      `${countryInEnglish(place.countryCode) ?? place.countryCode}: ` +
      examples.map((row) => `${row[0]} → ${row[column]}`).join("; ") +
      "\n\n"
    : "";
  return [
    { role: "system", content: RULES[locale] },
    {
      role: "user",
      content:
        conventions +
        "Place to name:\n" +
        JSON.stringify({ items: [describePlace(place)] }),
    },
  ];
};

export const NAME_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: { id: { type: "string" }, name: { type: "string" } },
        required: ["id", "name"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
} as const;

export const nameFrom = (text: string): string => {
  try {
    const parsed = JSON.parse(text);
    const name = parsed?.items?.[0]?.name;
    return typeof name === "string" ? name.trim() : "";
  } catch {
    return "";
  }
};
