import { NextRequest } from "next/server";
import {
  DEFAULT_LANG_STORE_NAME,
  Language,
  WEATHER_SEGMENT,
  toLanguage,
} from "@/constants/i18n";
import {
  internalPathFor,
  languageFromAcceptHeader,
  movedPathFor,
  splitLocalePath,
} from "@/middleware/localePath";

export type AddressResolution =
  | { kind: "rewrite"; url: URL; lang: Language }
  | { kind: "redirect"; url: URL; lang: Language }
  | { kind: "pass" };

const preferredLanguage = (req: NextRequest): Language => {
  const stored = req.cookies.get(DEFAULT_LANG_STORE_NAME)?.value;
  if (stored) return toLanguage(stored);
  return languageFromAcceptHeader(req.headers.get("accept-language"));
};

const FILE_EXTENSION = /\.[a-zA-Z][a-zA-Z0-9]{0,11}$/;

const isFileRequest = (pathname: string): boolean => {
  const last = pathname.split("/").filter(Boolean).at(-1);
  return Boolean(last && FILE_EXTENSION.test(last));
};

export const resolveAddress = (req: NextRequest): AddressResolution => {
  const pathname = decodeURIComponent(req.nextUrl.pathname);
  if (isFileRequest(pathname)) return { kind: "pass" };

  const localized = splitLocalePath(pathname);

  if (localized) {
    const moved = movedPathFor(localized.rest);
    if (moved) {
      const url = req.nextUrl.clone();
      url.pathname = `/${localized.lang}${moved}`;
      return { kind: "redirect", url, lang: localized.lang };
    }

    const internal = internalPathFor(localized);
    if (!internal) return { kind: "pass" };

    const url = req.nextUrl.clone();
    url.pathname = internal;
    return { kind: "rewrite", url, lang: localized.lang };
  }

  const lang = preferredLanguage(req);
  const segments = pathname.split("/").filter(Boolean);
  const url = req.nextUrl.clone();

  if (!segments.length) {
    url.pathname = `/${lang}`;
    return { kind: "redirect", url, lang };
  }

  if (Object.values(WEATHER_SEGMENT).includes(segments[0])) {
    url.pathname = `/${lang}/${WEATHER_SEGMENT[lang]}/${segments
      .slice(1)
      .join("/")}`;
    return { kind: "redirect", url, lang };
  }

  url.pathname = `/${lang}${movedPathFor(pathname) ?? pathname}`;
  return { kind: "redirect", url, lang };
};
