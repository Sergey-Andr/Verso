import {
  DEFAULT_LANGUAGE,
  Language,
  LANGUAGES,
  WEATHER_SEGMENT,
  isLanguage,
} from "@/constants/i18n";

export type LocalePath = {
  lang: Language;
  /** путь без языкового префикса, всегда начинается со слэша */
  rest: string;
};

export const splitLocalePath = (pathname: string): LocalePath | null => {
  const [, first, ...tail] = pathname.split("/");
  if (!isLanguage(first)) return null;
  return { lang: first, rest: `/${tail.join("/")}`.replace(/\/+$/, "") || "/" };
};

const WEATHER_SEGMENTS = new Set(Object.values(WEATHER_SEGMENT));

export const internalPathFor = ({ lang, rest }: LocalePath): string | null => {
  if (rest === "/") return "/";

  const parts = rest.split("/").filter(Boolean);
  if (WEATHER_SEGMENTS.has(parts[0])) {
    const [, city, lat, lon] = parts;
    if (!city || !lat || !lon) return null;
    return `/weather/${city}/${lat}/${lon}`;
  }

  return `/${parts.join("/")}` || "/";
};

export const POLICY_PATH = "/policy";

const MOVED_PATHS: Record<string, string> = {
  "/privacy": POLICY_PATH,
};

export const movedPathFor = (rest: string): string | null => {
  const [, first, ...tail] = rest.split("/");
  const moved = MOVED_PATHS[`/${first}`];
  if (!moved) return null;
  return tail.length ? `${moved}/${tail.join("/")}` : moved;
};

export const policyPath = (lang: Language = DEFAULT_LANGUAGE): string =>
  `/${lang}${POLICY_PATH}`;

export const isPolicyPath = (pathname: string | null | undefined): boolean =>
  Boolean(pathname) && splitLocalePath(pathname as string)?.rest === POLICY_PATH;

export const localizedCityPath = (
  city: string,
  lat: string | number,
  lon: string | number,
  lang: Language = DEFAULT_LANGUAGE,
): string =>
  `/${lang}/${encodeURIComponent(WEATHER_SEGMENT[lang])}/${encodeURIComponent(
    city,
  )}/${lat}/${lon}`;

export const swapLanguageInPath = (
  pathname: string,
  lang: Language,
): string => {
  const split = splitLocalePath(pathname);
  if (!split) return `/${lang}`;

  const parts = split.rest.split("/").filter(Boolean);
  if (WEATHER_SEGMENTS.has(parts[0])) {
    parts[0] = WEATHER_SEGMENT[lang];
  }

  return parts.length ? `/${lang}/${parts.join("/")}` : `/${lang}`;
};

export const languageFromAcceptHeader = (header?: string | null): Language => {
  if (!header) return DEFAULT_LANGUAGE;

  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.trim().slice(0, 2).toLowerCase(), q: Number(q ?? 1) };
    })
    .filter((item) => Number.isFinite(item.q))
    .sort((a, b) => b.q - a.q);

  const match = ranked.find((item) =>
    (LANGUAGES as readonly string[]).includes(item.tag),
  );
  return (match?.tag as Language) ?? DEFAULT_LANGUAGE;
};
