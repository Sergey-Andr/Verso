import type { PlaceInput } from "./types";

const GEOCODER = "https://geocoding-api.open-meteo.com/v1/search";
const SEARCH_COUNT = 10;
const MATCH_KM = 30;
const KM_PER_DEGREE = 111;

type GeocoderPlace = {
  id?: number;
  name?: string;
  latitude?: number;
  longitude?: number;
  feature_code?: string;
  country_code?: string;
  population?: number;
  admin1?: string;
};

const distanceKm = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const midLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dLat = (a.lat - b.lat) * KM_PER_DEGREE;
  const dLon = (a.lon - b.lon) * KM_PER_DEGREE * Math.cos(midLat);
  return Math.hypot(dLat, dLon);
};

export const nearestPlace = (
  results: GeocoderPlace[],
  lat: number,
  lon: number,
): GeocoderPlace | null => {
  let best: { km: number; settlement: boolean; place: GeocoderPlace } | null = null;
  for (const place of results) {
    if (typeof place.latitude !== "number" || typeof place.longitude !== "number") continue;
    const km = distanceKm({ lat, lon }, { lat: place.latitude, lon: place.longitude });
    if (km > MATCH_KM) continue;
    const settlement = (place.feature_code ?? "").startsWith("PPL");
    const better =
      !best ||
      (settlement && !best.settlement) ||
      (settlement === best.settlement && km < best.km);
    if (better) best = { km, settlement, place };
  }
  return best?.place ?? null;
};

export const completePlace = async (
  place: PlaceInput,
  fetcher: typeof fetch = fetch,
): Promise<PlaceInput> => {
  if (place.countryCode && place.featureCode) return { ...place, pointIsPlace: true };
  try {
    const url = `${GEOCODER}?${new URLSearchParams({
      name: place.name,
      count: String(SEARCH_COUNT),
      language: "en",
      format: "json",
    })}`;
    const res = await fetcher(url);
    if (!res.ok) return { ...place, pointIsPlace: false };
    const data = await res.json();
    const results: GeocoderPlace[] = Array.isArray(data?.results) ? data.results : [];
    const byId = place.geonameId ? results.find((r) => r.id === place.geonameId) : undefined;
    const found = byId ?? nearestPlace(results, place.lat, place.lon);
    if (!found || typeof found.latitude !== "number" || typeof found.longitude !== "number")
      return { ...place, pointIsPlace: false };
    return {
      ...place,
      lat: found.latitude,
      lon: found.longitude,
      pointIsPlace: true,
      geonameId: place.geonameId ?? found.id,
      countryCode: place.countryCode ?? found.country_code,
      featureCode: place.featureCode ?? found.feature_code,
      population: place.population ?? found.population,
      admin: place.admin ?? found.admin1,
    };
  } catch {
    return { ...place, pointIsPlace: false };
  }
};
