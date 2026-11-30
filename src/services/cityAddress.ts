const MAX_CITY_NAME_LENGTH = 80;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

export type CityAddress = { city: string; lat: number; lon: number };
export type PlaceAddress = { city: string; placeId: number };

export const parseCityName = (rawCity: string): string | null => {
  let city: string;
  try {
    city = decodeURIComponent(rawCity ?? "").trim();
  } catch {
    return null;
  }

  if (
    !city ||
    city.length > MAX_CITY_NAME_LENGTH ||
    CONTROL_CHARS.test(city) ||
    city.includes("/")
  ) {
    return null;
  }
  return city;
};

const PLACE_ID = /^[1-9]\d{0,9}$/;

export const parsePlaceAddress = (
  rawCity: string,
  rawPlace: string,
): PlaceAddress | null => {
  const city = parseCityName(rawCity);
  if (!city || !PLACE_ID.test(rawPlace ?? "")) return null;
  const placeId = Number(rawPlace);
  return Number.isSafeInteger(placeId) ? { city, placeId } : null;
};

export const parseCityAddress = (
  rawCity: string,
  rawLat: string,
  rawLon: string,
): CityAddress | null => {
  const city = parseCityName(rawCity);
  if (!city) return null;

  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return null;
  }

  return { city, lat, lon };
};

const foldName = (value: string): string =>
  value
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/['’ʼ`]/g, "")
    .replace(/[\s\-–—]+/g, " ")
    .trim();

export const isSameCityName = (a: string, b: string): boolean =>
  foldName(a) === foldName(b);

const CANONICAL_NAME_TTL_SECONDS = 24 * 60 * 60;

export const fetchCanonicalCityName = async ({
  lat,
  lon,
  lang,
}: {
  lat: number;
  lon: number;
  lang: string;
}): Promise<string | null> => {
  const key = process.env.API_KEY;
  if (!key) return null;

  const url = new URL("https://api.openweathermap.org/geo/1.0/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("limit", "1");
  url.searchParams.set("appid", key);

  try {
    const response = await fetch(url, {
      next: { revalidate: CANONICAL_NAME_TTL_SECONDS },
    });
    if (!response.ok) return null;

    const [place] = (await response.json()) as Array<{
      name?: string;
      local_names?: Record<string, string>;
    }>;
    if (!place) return null;

    const localized = place.local_names?.[lang];
    return (localized || place.name || "").trim() || null;
  } catch {
    return null;
  }
};
