import {
  FIRST_CITY,
  LATEST_CITY,
  MY_CITIES,
  REQUESTED_CITIES,
} from "@/constants";
import { getCookie, setCookie } from "@/utils/store";

export const MACHINE_BATCH_PREFIX = "ai_tr_v2:";
export const MACHINE_SINGLE_PREFIX = "ai_tr_single_v1:";

export type KeyValueStore = {
  keys: () => string[];
  get: (key: string) => string | null;
  set: (key: string, value: string) => void;
  remove: (key: string) => void;
};

export type CookieStore = {
  get: (name: string) => string | null;
  set: (name: string, value: string) => void;
};

type Source = { city: string; country?: string };
type Reversal = { translated: Source; source: Source };

const parse = (value: string | null): any => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const readReversals = (store: KeyValueStore): Reversal[] => {
  const reversals: Reversal[] = [];
  for (const key of store.keys()) {
    if (key.startsWith(MACHINE_BATCH_PREFIX)) {
      const dict = parse(store.get(key));
      if (!dict || typeof dict !== "object") continue;
      for (const [raw, entry] of Object.entries<any>(dict)) {
        const [city, country] = raw.split("|");
        const translated = text(entry?.city);
        if (!translated || !text(city) || translated === text(city)) continue;
        reversals.push({
          translated: { city: translated, country: text(entry?.country) || undefined },
          source: { city: text(city), country: text(country) || undefined },
        });
      }
    } else if (key.startsWith(MACHINE_SINGLE_PREFIX)) {
      const dict = parse(store.get(key));
      if (!dict || typeof dict !== "object") continue;
      for (const [raw, entry] of Object.entries<any>(dict)) {
        const translated = text(entry?.v);
        if (!translated || !text(raw) || translated === text(raw)) continue;
        reversals.push({
          translated: { city: translated },
          source: { city: text(raw) },
        });
      }
    }
  }
  return reversals;
};

const findSource = (
  reversals: Reversal[],
  label: unknown,
  country: unknown,
): Source | null => {
  const city = text(label);
  if (!city) return null;
  const hit = reversals.find(
    ({ translated }) =>
      translated.city === city &&
      (!translated.country || !text(country) || translated.country === text(country)),
  );
  return hit?.source ?? null;
};

const revertEntry = <T extends Record<string, any>>(
  entry: T,
  labelKey: "cityLabel" | "city",
  reversals: Reversal[],
): T | null => {
  const source = findSource(reversals, entry?.[labelKey], entry?.country);
  if (!source) return null;
  const next: Record<string, any> = { ...entry, [labelKey]: source.city };
  if (source.country && entry.country) next.country = source.country;
  delete next.geonameId;
  delete next.labelLang;
  return next as T;
};

export type ForgetReport = {
  cookies: string[];
  myCities: string[];
  requestedCities: boolean;
  removedKeys: string[];
};

export const forgetMachineNames = (
  store: KeyValueStore,
  cookies: CookieStore,
): ForgetReport => {
  const report: ForgetReport = {
    cookies: [],
    myCities: [],
    requestedCities: false,
    removedKeys: [],
  };
  const cacheKeys = store
    .keys()
    .filter(
      (key) =>
        key.startsWith(MACHINE_BATCH_PREFIX) ||
        key.startsWith(MACHINE_SINGLE_PREFIX),
    );
  if (!cacheKeys.length) return report;

  const reversals = readReversals(store);

  for (const name of [LATEST_CITY, FIRST_CITY]) {
    const value = parse(cookies.get(name));
    if (!value || typeof value !== "object") continue;
    const reverted = revertEntry(value, "cityLabel", reversals);
    if (!reverted) continue;
    cookies.set(name, JSON.stringify(reverted));
    report.cookies.push(name);
  }

  const revertList = (key: string, labelKey: "cityLabel" | "city") => {
    const list = parse(store.get(key));
    if (!Array.isArray(list)) return [];
    const changed: string[] = [];
    const next = list.map((entry) => {
      const reverted =
        entry && typeof entry === "object"
          ? revertEntry(entry, labelKey, reversals)
          : null;
      if (!reverted) return entry;
      changed.push(`${entry.lat},${entry.lon}`);
      return reverted;
    });
    if (changed.length) store.set(key, JSON.stringify(next));
    return changed;
  };

  report.myCities = revertList(MY_CITIES, "cityLabel");
  report.requestedCities = revertList(REQUESTED_CITIES, "city").length > 0;

  for (const key of cacheKeys) {
    store.remove(key);
    report.removedKeys.push(key);
  }
  return report;
};

const browserStore = (): KeyValueStore | null => {
  try {
    if (typeof window === "undefined") return null;
    const local = window.localStorage;
    return {
      keys: () => Array.from({ length: local.length }, (_, i) => local.key(i) ?? "").filter(Boolean),
      get: (key) => local.getItem(key),
      set: (key, value) => local.setItem(key, value),
      remove: (key) => local.removeItem(key),
    };
  } catch {
    return null;
  }
};

export const forgetMachineNamesInBrowser = (): ForgetReport | null => {
  const store = browserStore();
  if (!store) return null;
  try {
    return forgetMachineNames(store, { get: getCookie, set: setCookie });
  } catch {
    return null;
  }
};
