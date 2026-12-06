const PLACE_TTL_SECONDS = 24 * 60 * 60;
const PLACE_MATCH_KM = 30;
const KM_PER_DEGREE = 111;
const SEARCH_COUNT = 10;

export type CityPlace = {
  region: string | null;
  country: string | null;
  regionId?: number;
  countryCode?: string;
};

type GeocoderPlace = {
  name?: string | null;
  admin1?: string | null;
  admin1_id?: number | null;
  country?: string | null;
  country_code?: string | null;
};

type GeocoderResult = GeocoderPlace & {
  latitude?: number;
  longitude?: number;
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

const clean = (value?: string | null) => (value ?? "").trim() || null;

const normalizeRegion = (region: string | null) =>
  region ? region.replace(/ (Область|Район)$/u, (m) => m.toLowerCase()) : null;

const fold = (value: string) =>
  value
    .toLocaleLowerCase()
    .replace(/ё/g, "е")
    .replace(/['’ʼ`]/g, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[\s\-–—,.()]+/)
    .filter(Boolean);

const regionRepeatsCity = (region: string, city: string) => {
  const cityWords = fold(city);
  if (!cityWords.length) return false;
  const regionWords = fold(region);
  return regionWords.some((_, i) =>
    cityWords.every((word, j) => regionWords[i + j] === word),
  );
};

const LATIN = /[A-Za-zÀ-ɏ]/;

export const countryLabel = (
  country: string | null | undefined,
  code: string | null | undefined,
  lang?: string,
): string | null => {
  const given = clean(country);
  if (!code || (lang !== "uk" && lang !== "ru")) return given;
  if (given && !LATIN.test(given)) return given;
  try {
    const named = new Intl.DisplayNames([lang], { type: "region" }).of(code.toUpperCase());
    return named && named !== code.toUpperCase() ? named : given;
  } catch {
    return given;
  }
};

export const placeOf = (result: GeocoderPlace, lang?: string): CityPlace | null => {
  const name = clean(result.name);
  const admin1 = normalizeRegion(clean(result.admin1));
  const region =
    admin1 && name && regionRepeatsCity(admin1, name) ? null : admin1;
  const country = countryLabel(result.country, result.country_code, lang);
  if (!region && !country) return null;
  return {
    region,
    country,
    ...(region && result.admin1_id ? { regionId: result.admin1_id } : {}),
    ...(result.country_code ? { countryCode: result.country_code } : {}),
  };
};

export const pickNearestPlace = (
  results: GeocoderResult[],
  lat: number,
  lon: number,
  lang?: string,
): CityPlace | null => {
  let best: { km: number; result: GeocoderResult } | null = null;
  for (const result of results) {
    if (
      typeof result.latitude !== "number" ||
      typeof result.longitude !== "number"
    ) {
      continue;
    }
    const km = distanceKm(
      { lat, lon },
      { lat: result.latitude, lon: result.longitude },
    );
    if (km > PLACE_MATCH_KM) continue;
    if (!best || km < best.km) best = { km, result };
  }
  return best ? placeOf(best.result, lang) : null;
};

export const placeLabel = (
  city: string,
  place: CityPlace | null | undefined,
): string | null => {
  if (!place) return null;
  const parts = [
    place.region && !regionRepeatsCity(place.region, city)
      ? place.region
      : null,
    place.country,
  ].filter((part): part is string => Boolean(part));
  return parts.length ? parts.join(", ") : null;
};

export const cityWithPlace = (
  city: string,
  place: CityPlace | null | undefined,
): string => {
  const label = placeLabel(city, place);
  return label ? `${city}, ${label}` : city;
};

export const fetchCityPlace = async ({
  name,
  lat,
  lon,
  lang,
}: {
  name: string;
  lat: number;
  lon: number;
  lang: string;
}): Promise<CityPlace | null> => {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", name);
  url.searchParams.set("count", String(SEARCH_COUNT));
  url.searchParams.set("language", lang);
  url.searchParams.set("format", "json");

  try {
    const response = await fetch(url, {
      next: { revalidate: PLACE_TTL_SECONDS },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { results?: GeocoderResult[] };
    return pickNearestPlace(data?.results ?? [], lat, lon, lang);
  } catch {
    return null;
  }
};
