import {
  NameIndex,
  countryAt,
  loadIndex,
  nearestPosition,
  searchNames,
} from "@/app/api/cities/search/nameIndex";
import { loadIpTable, countryByIp } from "@/app/api/cities/search/ipCountry";
import { clientIp } from "@/app/api/cities/search/ipAddress";
import { countryAffinity } from "@/app/api/cities/search/countryAffinity";
import timezoneCountries from "@/app/api/cities/search/timezoneCountries.json";
import { rankResults } from "@/services/citySearch/rank";

const GEOCODER = "https://geocoding-api.open-meteo.com/v1";
const PLACE_TTL_SECONDS = 24 * 60 * 60;
const SAME_NAME_KM = 30;
const KM_PER_DEGREE = 111;

export type GeonamesPlace = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string | null;
  country?: string | null;
};

export const isPlaceId = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

export type PlaceLookup =
  | { kind: "found"; place: GeonamesPlace }
  | { kind: "missing" }
  | { kind: "unavailable" };

export const fetchPlaceById = async (
  id: number,
  lang: string,
): Promise<PlaceLookup> => {
  if (!isPlaceId(id)) return { kind: "missing" };
  let response: Response;
  try {
    response = await fetch(
      `${GEOCODER}/get?id=${id}&language=${encodeURIComponent(lang)}`,
      { next: { revalidate: PLACE_TTL_SECONDS } },
    );
  } catch {
    return { kind: "unavailable" };
  }
  if (response.status === 404 || response.status === 400)
    return { kind: "missing" };
  if (!response.ok) return { kind: "unavailable" };

  let place: any;
  try {
    place = await response.json();
  } catch {
    return { kind: "unavailable" };
  }
  if (
    place?.id !== id ||
    typeof place.latitude !== "number" ||
    typeof place.longitude !== "number" ||
    typeof place.name !== "string" ||
    !place.name.trim()
  ) {
    return { kind: "missing" };
  }
  return {
    kind: "found",
    place: {
      id,
      name: place.name.trim(),
      latitude: place.latitude,
      longitude: place.longitude,
      admin1: place.admin1 ?? null,
      country: place.country ?? null,
    },
  };
};

let positions: Map<number, number> | null = null;

const positionOf = (index: NameIndex, id: number): number | undefined => {
  if (!positions) {
    positions = new Map();
    for (let i = 0; i < index.id.length; i += 1) positions.set(index.id[i], i);
  }
  return positions.get(id);
};

const distanceKm = (index: NameIndex, at: number, lat: number, lon: number) => {
  const midLat = ((index.lat[at] + lat) / 2) * (Math.PI / 180);
  const dLat = (index.lat[at] - lat) * KM_PER_DEGREE;
  const dLon = (index.lon[at] - lon) * KM_PER_DEGREE * Math.cos(midLat);
  return Math.hypot(dLat, dLon);
};

export const nearestPlaceIdIn = (
  index: NameIndex,
  lat: number,
  lon: number,
  name?: string | null,
): number | null => {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  if (name?.trim()) {
    let best: { km: number; id: number } | null = null;
    for (const candidate of searchNames(index, name)) {
      if (candidate.typos !== 0 || !candidate.whole) continue;
      const at = positionOf(index, candidate.id);
      if (at === undefined) continue;
      const km = distanceKm(index, at, lat, lon);
      if (km <= SAME_NAME_KM && (!best || km < best.km))
        best = { km, id: candidate.id };
    }
    if (best) return best.id;
  }

  const at = nearestPosition(index, lat, lon);
  return at < 0 ? null : index.id[at];
};

export const indexedPoint = (
  id: number,
): { latitude: number; longitude: number } | null => {
  const index = loadIndex();
  if (!index) return null;
  const at = positionOf(index, id);
  return at === undefined
    ? null
    : { latitude: index.lat[at], longitude: index.lon[at] };
};

export const nearestPlaceId = (
  lat: number,
  lon: number,
  name?: string | null,
): number | null => {
  const index = loadIndex();
  return index ? nearestPlaceIdIn(index, lat, lon, name) : null;
};

export const placeIdByName = (
  name: string,
  request: { forwardedFor: string | null; acceptLanguage: string | null },
): number | null => {
  const index = loadIndex();
  if (!index) return null;
  const ipTable = loadIpTable();
  const affinity = countryAffinity({
    signals: {},
    ipCountry: ipTable
      ? countryByIp(ipTable, clientIp(request.forwardedFor))
      : null,
    acceptLanguage: request.acceptLanguage,
    timeZones: timezoneCountries.zones as Record<string, string>,
    countryAt: (p) => countryAt(index, p.lat, p.lon),
  });
  const [best] = rankResults(searchNames(index, name), affinity, 1);
  return best?.id ?? null;
};

type SearchHit = { id?: number; latitude?: number; longitude?: number };

const searchOnline = async (name: string, lang: string): Promise<SearchHit[]> => {
  try {
    const response = await fetch(
      `${GEOCODER}/search?name=${encodeURIComponent(name)}&count=10&language=${encodeURIComponent(lang)}&format=json`,
      { next: { revalidate: PLACE_TTL_SECONDS } },
    );
    if (!response.ok) return [];
    const data = (await response.json()) as { results?: SearchHit[] };
    return data?.results ?? [];
  } catch {
    return [];
  }
};

const kmBetween = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const midLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  return Math.hypot(
    (a.lat - b.lat) * KM_PER_DEGREE,
    (a.lon - b.lon) * KM_PER_DEGREE * Math.cos(midLat),
  );
};

export const pickNearestHit = (
  hits: SearchHit[],
  lat: number,
  lon: number,
): number | null => {
  let best: { km: number; id: number } | null = null;
  for (const hit of hits) {
    if (
      !isPlaceId(hit.id) ||
      typeof hit.latitude !== "number" ||
      typeof hit.longitude !== "number"
    )
      continue;
    const km = kmBetween({ lat, lon }, { lat: hit.latitude, lon: hit.longitude });
    if (km <= SAME_NAME_KM && (!best || km < best.km)) best = { km, id: hit.id };
  }
  return best?.id ?? null;
};

export const resolveCoordinateAddress = async (
  name: string,
  lat: number,
  lon: number,
  lang: string,
): Promise<number | null> =>
  nearestPlaceId(lat, lon, name) ??
  pickNearestHit(await searchOnline(name, lang), lat, lon);

export const resolveNameAddress = async (
  name: string,
  lang: string,
  request: { forwardedFor: string | null; acceptLanguage: string | null },
): Promise<number | null> => {
  const local = placeIdByName(name, request);
  if (local) return local;
  const [first] = await searchOnline(name, lang);
  return isPlaceId(first?.id) ? first.id : null;
};
