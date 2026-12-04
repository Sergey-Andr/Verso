import { LocationResult } from "@/types/geolocation";
import { shouldTranslate } from "@/app/(components)/SearchCity";
import { mergeCandidates } from "@/services/citySearch/merge";
import { readSearchSignals } from "@/services/citySearch/clientSignals";
import { EXCLUDED_COUNTRIES } from "@/services/citySearch/countries";
import type { CountryAffinity, LocalCandidate } from "@/services/citySearch/types";

const GEOCODER = "https://geocoding-api.open-meteo.com/v1";
const GEOCODER_COUNT = 20;

const searchGeocoder = async (
  name: string,
  lang: string,
  signal?: AbortSignal,
): Promise<LocationResult[]> => {
  const resp = await fetch(
    `${GEOCODER}/search?name=${encodeURIComponent(name)}&count=${GEOCODER_COUNT}&language=${lang}&format=json`,
    { method: "GET", cache: "no-cache", signal },
  );
  if (!resp.ok) return [];
  const data = await resp.json();
  return data?.results ?? [];
};

const fetchPlaceById = async (
  id: number,
  lang: string,
  signal?: AbortSignal,
): Promise<LocationResult | null> => {
  try {
    const resp = await fetch(`${GEOCODER}/get?id=${id}&language=${lang}`, {
      method: "GET",
      signal,
    });
    if (!resp.ok) return null;
    const place = await resp.json();
    return place?.id === id ? place : null;
  } catch (error) {
    if (signal?.aborted) throw error;
    return null;
  }
};

type LocalSearch = { candidates: LocalCandidate[]; affinity: CountryAffinity };

const searchLocal = async (
  q: string,
  signal?: AbortSignal,
): Promise<LocalSearch> => {
  try {
    const resp = await fetch("/api/cities/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q, signals: readSearchSignals() }),
      signal,
    });
    if (!resp.ok) return { candidates: [], affinity: {} };
    const data = await resp.json();
    return {
      candidates: Array.isArray(data?.candidates) ? data.candidates : [],
      affinity: data?.affinity && typeof data.affinity === "object" ? data.affinity : {},
    };
  } catch (error) {
    if (signal?.aborted) throw error;
    return { candidates: [], affinity: {} };
  }
};

let warmed = false;

export const warmCitySearch = () => {
  if (warmed || typeof window === "undefined") return;
  warmed = true;
  fetch("/api/cities/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: "" }),
  }).catch(() => {
    warmed = false;
  });
};

export const findCitiesByName = async (
  name: string,
  lang: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<LocationResult[]> => {
  const q = name.trim();
  const [geocoder, local] = await Promise.all([
    searchGeocoder(q, lang, signal),
    searchLocal(q, signal),
  ]);

  const ranked = mergeCandidates(q, geocoder, local.candidates, local.affinity);
  const places = await Promise.all(
    ranked.map((entry) => entry.place ?? fetchPlaceById(entry.id, lang, signal)),
  );

  return places
    .filter((city): city is LocationResult => !!city)
    .filter((city) => !EXCLUDED_COUNTRIES.includes(city.country_code))
    .map((city) => {
      const needTranslate =
        shouldTranslate(city.name, lang) ||
        shouldTranslate(city.admin1, lang) ||
        shouldTranslate(city.admin2, lang) ||
        shouldTranslate(city.country, lang);
      return { ...city, needTranslate };
    });
};

export const fetchCityByCords = async ({
  lat,
  lon,
  lang,
}: {
  lat: number;
  lon: number;
  lang: string;
}) => {
  return await fetch(
    `/api/reverse-geocode?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}&lang=${lang}`,
    { method: "GET", cache: "no-store" },
  );
};
