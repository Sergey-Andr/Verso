import { soundSimilarity } from "./sound";
import type { Locale, PlaceInput, Reference } from "./types";

export const MIN_SIMILARITY = 0.5;

const LATIN = /[A-Za-zÀ-ɏ]/;
const LATIN_CHAR = /^[A-Za-zÀ-ɏ]$/;
const CYRILLIC = /[А-яІіЇїЄєҐґ]/;

const FOREIGN_LETTERS: Record<Locale, RegExp> = {
  uk: /[ыэъёЫЭЪЁ]/,
  ru: /[іїєґІЇЄҐ]/,
};

const ALPHABET: Record<Locale, string> = { uk: "Ukrainian", ru: "Russian" };

export const wordCount = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;

export const addsWords = (source: string, answer: string): boolean =>
  /[()]/.test(answer) || wordCount(answer) > wordCount(source);

const TWINS: Record<string, string> = {
  a: "а", e: "е", i: "і", o: "о", c: "с", p: "р", x: "х", y: "у", k: "к",
  A: "А", E: "Е", I: "І", O: "О", C: "С", P: "Р", X: "Х", K: "К", M: "М", H: "Н", T: "Т", B: "В",
};

export const famousElsewhere = (
  answer: string,
  place: PlaceInput,
  locale: Locale,
  reference: Reference,
): string | null => {
  const hit = reference.famous[locale][answer.toLocaleLowerCase(locale)];
  if (!hit || !place.countryCode) return null;
  const [name, country] = hit.split("|");
  return country === place.countryCode ? null : `${name}, ${country}`;
};

export const checkAnswer = (
  answer: string,
  place: PlaceInput,
  locale: Locale,
  reference: Reference,
  first = true,
): string | null => {
  const a = (answer ?? "").trim();
  if (!a) return "the answer is empty";
  if (LATIN.test(a)) return `«${a}» contains Latin letters; write the whole name in Cyrillic`;
  if (FOREIGN_LETTERS[locale].test(a))
    return `«${a}» uses letters that do not exist in the ${ALPHABET[locale]} alphabet`;
  if (addsWords(place.name, a))
    return `«${a}» adds words that are not part of the name «${place.name}»; return the bare name of the place`;
  if (soundSimilarity(place.name, a) < MIN_SIMILARITY)
    return (
      `«${a}» does not sound like «${place.name}»; it looks like the name of a different place or a ` +
      `translation of the words. Transcribe how «${place.name}» is pronounced locally`
    );
  const other = first ? famousElsewhere(a, place, locale, reference) : null;
  if (other)
    return (
      `«${a}» is the established name of ${other}, a different, better-known place. This place is ` +
      `${place.name} in ${[place.admin, place.country].filter(Boolean).join(", ")}. If local ` +
      `pronunciation of this place gives exactly the same spelling, repeat it; otherwise transcribe ` +
      `how this place is pronounced locally`
    );
  return null;
};

export const fixTwins = (answer: string, locale: Locale): string => {
  if (!CYRILLIC.test(answer ?? "")) return answer;
  return [...answer]
    .map((ch) => {
      if (!LATIN_CHAR.test(ch)) return ch;
      const base = ch.normalize("NFKD").replace(/\p{M}/gu, "");
      const twin = TWINS[base] ?? base;
      return locale === "ru" && twin === "і" ? "и" : twin;
    })
    .join("");
};
