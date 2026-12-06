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
import { fetchCanonicalCityName } from "@/services/cityAddress";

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
  admin1Id?: number | null;
  country?: string | null;
  countryCode?: string | null;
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
      admin1Id: isPlaceId(place.admin1_id) ? place.admin1_id : null,
      country: place.country ?? null,
      countryCode:
        typeof place.country_code === "string" ? place.country_code : null,
    },
  };
};

const CYRILLIC = /\p{Script=Cyrillic}/u;
const LATIN = /\p{Script=Latin}/u;

export const writtenInInterface = (name: string, lang: string): boolean =>
  lang === "en"
    ? !CYRILLIC.test(name)
    : CYRILLIC.test(name) && !LATIN.test(name);

export const canonicalPlaceName = async ({
  place,
  lat,
  lon,
  lang,
}: {
  place: Pick<GeonamesPlace, "name"> | null;
  lat: number;
  lon: number;
  lang: string;
}): Promise<string | null> => {
  if (place && writtenInInterface(place.name, lang)) return place.name;
  return fetchCanonicalCityName({ lat, lon, lang });
};

export const canonicalNameById = async (
  id: number,
  lang: string,
): Promise<string | null> => {
  const lookup = await fetchPlaceById(id, lang);
  if (lookup.kind !== "found") return null;
  return canonicalPlaceName({
    place: lookup.place,
    lat: lookup.place.latitude,
    lon: lookup.place.longitude,
    lang,
  });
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

const isPoint = (lat: number, lon: number) =>
  Number.isFinite(lat) && Number.isFinite(lon);

export const sameNamePlaceIdIn = (
  index: NameIndex,
  lat: number,
  lon: number,
  name: string,
): number | null => {
  if (!isPoint(lat, lon) || !name.trim()) return null;
  let best: { km: number; id: number } | null = null;
  for (const candidate of searchNames(index, name)) {
    if (candidate.typos !== 0 || !candidate.whole) continue;
    const at = positionOf(index, candidate.id);
    if (at === undefined) continue;
    const km = distanceKm(index, at, lat, lon);
    if (km <= SAME_NAME_KM && (!best || km < best.km))
      best = { km, id: candidate.id };
  }
  return best?.id ?? null;
};

export const nearestPlaceIdIn = (
  index: NameIndex,
  lat: number,
  lon: number,
): number | null => {
  if (!isPoint(lat, lon)) return null;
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

export const placePointById = async (
  id: number,
  lang: string,
): Promise<{ lat: number; lon: number } | null> => {
  const lookup = await fetchPlaceById(id, lang);
  if (lookup.kind === "found")
    return { lat: lookup.place.latitude, lon: lookup.place.longitude };
  if (lookup.kind === "missing") return null;
  const point = indexedPoint(id);
  return point ? { lat: point.latitude, lon: point.longitude } : null;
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

type SearchHit = {
  id?: number;
  latitude?: number;
  longitude?: number;
  feature_code?: string;
};

const POPULATED_PLACE = /^PPL/;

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
      typeof hit.longitude !== "number" ||
      (hit.feature_code !== undefined &&
        !POPULATED_PLACE.test(hit.feature_code))
    )
      continue;
    const km = kmBetween({ lat, lon }, { lat: hit.latitude, lon: hit.longitude });
    if (km <= SAME_NAME_KM && (!best || km < best.km)) best = { km, id: hit.id };
  }
  return best?.id ?? null;
};

export const resolvePlaceId = async ({
  lat,
  lon,
  names,
  lang,
}: {
  lat: number;
  lon: number;
  names: Array<string | null | undefined>;
  lang: string;
}): Promise<number | null> => {
  if (!isPoint(lat, lon)) return null;
  const wanted = [
    ...new Set(
      names.map((name) => name?.trim() ?? "").filter((name) => name !== ""),
    ),
  ];
  const index = loadIndex();

  if (index) {
    for (const name of wanted) {
      const id = sameNamePlaceIdIn(index, lat, lon, name);
      if (id) return id;
    }
  }

  const online = await Promise.all(
    wanted.map(async (name) =>
      pickNearestHit(await searchOnline(name, lang), lat, lon),
    ),
  );
  const found = online.find(isPlaceId);
  if (found) return found;

  return index ? nearestPlaceIdIn(index, lat, lon) : null;
};

export const resolveCoordinateAddress = (
  name: string,
  lat: number,
  lon: number,
  lang: string,
): Promise<number | null> =>
  resolvePlaceId({ lat, lon, names: [name], lang });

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
