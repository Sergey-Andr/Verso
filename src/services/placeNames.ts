import { LANGUAGES, type Language } from "@/constants/i18n";
import { SAME_NAME_KM } from "@/app/(components)/MyCities/utils/sameCity";

const GEOCODER = "https://geocoding-api.open-meteo.com/v1";
const SEARCH_COUNT = 10;
const KM_PER_DEGREE = 111;

export type PlaceRef = {
  id?: number;
  label: string;
  lat: number;
  lon: number;
  labelLang?: string;
};

export type PlaceName = { id: number; name: string };

type GeocoderPlace = {
  id?: number;
  name?: string;
  latitude?: number;
  longitude?: number;
  feature_code?: string;
};

const distanceKm = (
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
) => {
  const midLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dLat = (a.lat - b.lat) * KM_PER_DEGREE;
  const dLon = (a.lon - b.lon) * KM_PER_DEGREE * Math.cos(midLat);
  return Math.hypot(dLat, dLon);
};

const isSettlement = (place: GeocoderPlace) =>
  (place.feature_code ?? "").startsWith("PPL");

export const pickPlace = (
  results: GeocoderPlace[],
  lat: number,
  lon: number,
): PlaceName | null => {
  let best: { km: number; settlement: boolean; place: PlaceName } | null = null;
  for (const result of results) {
    if (
      typeof result.id !== "number" ||
      typeof result.latitude !== "number" ||
      typeof result.longitude !== "number" ||
      !result.name?.trim()
    )
      continue;
    const km = distanceKm({ lat, lon }, { lat: result.latitude, lon: result.longitude });
    if (km > SAME_NAME_KM) continue;
    const settlement = isSettlement(result);
    const better =
      !best ||
      (settlement && !best.settlement) ||
      (settlement === best.settlement && km < best.km);
    if (better)
      best = { km, settlement, place: { id: result.id, name: result.name.trim() } };
  }
  return best?.place ?? null;
};

const getJson = async (url: string, signal?: AbortSignal) => {
  const response = await fetch(url, { method: "GET", signal });
  if (!response.ok) throw new Error(`geocoder ${response.status}`);
  return response.json();
};

export const fetchPlaceName = async (
  id: number,
  lang: Language,
  signal?: AbortSignal,
): Promise<PlaceName | null> => {
  const place = (await getJson(
    `${GEOCODER}/get?id=${id}&language=${lang}`,
    signal,
  )) as GeocoderPlace | null;
  const name = place?.name?.trim();
  return place?.id === id && name ? { id, name } : null;
};

const searchLanguages = (ref: PlaceRef, lang: Language): Language[] => {
  const first = LANGUAGES.find((code) => code === ref.labelLang);
  return [...new Set([first ?? lang, lang, ...LANGUAGES])];
};

const findPlace = async (
  ref: PlaceRef,
  lang: Language,
  signal?: AbortSignal,
): Promise<{ place: PlaceName; lang: Language } | null> => {
  for (const code of searchLanguages(ref, lang)) {
    const data = await getJson(
      `${GEOCODER}/search?name=${encodeURIComponent(ref.label)}&count=${SEARCH_COUNT}&language=${code}&format=json`,
      signal,
    );
    const place = pickPlace(data?.results ?? [], ref.lat, ref.lon);
    if (place) return { place, lang: code };
  }
  return null;
};

export const localizePlace = async (
  ref: PlaceRef,
  lang: Language,
  signal?: AbortSignal,
): Promise<PlaceName | null> => {
  if (typeof ref.id === "number") return fetchPlaceName(ref.id, lang, signal);
  if (!ref.label.trim()) return null;

  const found = await findPlace(ref, lang, signal);
  if (!found) return null;
  if (found.lang === lang) return found.place;
  return fetchPlaceName(found.place.id, lang, signal);
};
