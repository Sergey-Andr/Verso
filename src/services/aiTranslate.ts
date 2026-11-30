import { safeJsonParse } from "@/utils/store";

export type PlaceQuery = {
  name: string;
  lat: number;
  lon: number;
  geonameId?: number;
  countryCode?: string;
  country?: string;
  admin?: string;
  featureCode?: string;
  population?: number;
};

type Entry = { v: string | null; ts: number };
type Dict = Record<string, Entry>;

const PREFIX = "place_names_v1:";
const LEGACY_PREFIXES = ["ai_tr_v2:", "ai_tr_single_v1:"];
const MAX_ENTRIES = 2000;
const MAX_PER_REQUEST = 20;

const storageKey = (locale: string) => `${PREFIX}${locale}`;

export const placeKey = (place: PlaceQuery): string =>
  place.geonameId ? `g${place.geonameId}` : `${place.name}|${place.countryCode ?? place.country ?? ""}`;

const hasStorage = () => typeof window !== "undefined" && typeof localStorage !== "undefined";

let legacyCleared = false;
const clearLegacy = () => {
  if (legacyCleared || !hasStorage()) return;
  legacyCleared = true;
  try {
    const stale: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && LEGACY_PREFIXES.some((p) => key.startsWith(p))) stale.push(key);
    }
    stale.forEach((key) => localStorage.removeItem(key));
  } catch {}
};

const readDict = (locale: string): Dict => {
  if (!hasStorage()) return {};
  try {
    return safeJsonParse<Dict>(localStorage.getItem(storageKey(locale))) ?? {};
  } catch {
    return {};
  }
};

const writeDict = (locale: string, dict: Dict) => {
  if (!hasStorage()) return;
  const entries = Object.entries(dict);
  const kept =
    entries.length > MAX_ENTRIES
      ? Object.fromEntries(entries.sort((a, b) => b[1].ts - a[1].ts).slice(0, MAX_ENTRIES))
      : dict;
  try {
    localStorage.setItem(storageKey(locale), JSON.stringify(kept));
  } catch {}
};

export type TranslatableItem = {
  city: string;
  lat: number;
  lon: number;
  geonameId?: number;
  countryCode?: string;
  country?: string;
  admin?: string;
  featureCode?: string;
  population?: number;
};

export const placeQueryOf = (item: TranslatableItem): PlaceQuery => ({
  name: item.city,
  lat: item.lat,
  lon: item.lon,
  geonameId: item.geonameId,
  countryCode: item.countryCode,
  country: item.country,
  admin: item.admin,
  featureCode: item.featureCode,
  population: item.population,
});

export const withPlaceName = <T extends TranslatableItem>(
  item: T,
  names: Map<string, string>,
): T => {
  const name = names.get(placeKey(placeQueryOf(item)));
  return name ? { ...item, city: name } : item;
};

export async function translatePlaceNames(
  places: PlaceQuery[],
  locale: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<Map<string, string>> {
  clearLegacy();
  const result = new Map<string, string>();
  if (locale !== "uk" && locale !== "ru") return result;

  const dict = readDict(locale);
  const missing: PlaceQuery[] = [];
  const seen = new Set<string>();
  for (const place of places) {
    const key = placeKey(place);
    if (seen.has(key)) continue;
    seen.add(key);
    const hit = dict[key];
    if (hit) {
      if (hit.v) result.set(key, hit.v);
    } else missing.push(place);
  }
  if (!missing.length) return result;

  for (let i = 0; i < missing.length; i += MAX_PER_REQUEST) {
    const chunk = missing.slice(i, i + MAX_PER_REQUEST);
    const res = await fetch("/api/translate/place", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        locale,
        places: chunk.map((place) => ({ ...place, key: placeKey(place) })),
      }),
      signal,
    });
    if (!res.ok) throw new Error(`translate ${res.status}`);
    const { names } = (await res.json()) as { names?: Record<string, string | null> };
    const now = Date.now();
    for (const [key, value] of Object.entries(names ?? {})) {
      dict[key] = { v: value, ts: now };
      if (value) result.set(key, value);
    }
  }
  writeDict(locale, dict);
  return result;
}
