export const DEFAULT_LANG_STORE_NAME = "i18nextLng" as const;

export const LANGUAGES = ["uk", "ru", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = "uk";

export const LANG_HEADER = "x-verso-lang" as const;

export const WEATHER_SEGMENT: Record<Language, string> = {
  uk: "погода",
  ru: "погода",
  en: "weather",
};

export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);

export const toLanguage = (value: unknown): Language => {
  if (isLanguage(value)) return value;
  if (typeof value === "string") {
    const short = value.slice(0, 2).toLowerCase();
    if (isLanguage(short)) return short;
  }
  return DEFAULT_LANGUAGE;
};
