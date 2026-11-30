import { StoredCity } from "@/app/(components)/MyCities/types";

const SAME_POINT_KM = 1.5;
export const SAME_NAME_KM = 30;
const KM_PER_DEGREE = 111;

type Comparable = Pick<
  StoredCity,
  "cityLabel" | "country" | "lat" | "lon" | "geonameId"
>;

export const cityKey = (city: Pick<StoredCity, "lat" | "lon">) =>
  `${city.lat},${city.lon}`;

export const readGeonameId = (value: unknown): number | undefined => {
  const id = typeof value === "string" ? Number(value) : value;
  return typeof id === "number" && Number.isSafeInteger(id) && id > 0
    ? id
    : undefined;
};

const distanceKm = (a: Comparable, b: Comparable) => {
  const midLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dLat = (a.lat - b.lat) * KM_PER_DEGREE;
  const dLon = (a.lon - b.lon) * KM_PER_DEGREE * Math.cos(midLat);
  return Math.hypot(dLat, dLon);
};

const normalizeLabel = (value?: string) =>
  (value ?? "").trim().toLocaleLowerCase();

const sameCountry = (a: Comparable, b: Comparable) =>
  !a.country || !b.country || a.country === b.country;

export const sameCity = (a: Comparable, b: Comparable) => {
  if (a.geonameId && b.geonameId) return a.geonameId === b.geonameId;
  if (!sameCountry(a, b)) return false;

  const km = distanceKm(a, b);
  if (km <= SAME_POINT_KM) return true;
  if (km > SAME_NAME_KM) return false;

  const labelA = normalizeLabel(a.cityLabel);
  const labelB = normalizeLabel(b.cityLabel);
  return Boolean(labelA) && labelA === labelB;
};

export const adoptGeonameId = (
  cities: StoredCity[],
  city: Comparable,
): StoredCity[] => {
  const id = city.geonameId;
  if (!id || cities.some((entry) => entry.geonameId === id)) return cities;

  const index = cities.findIndex(
    (entry) => !entry.geonameId && sameCity(entry, city),
  );
  if (index < 0) return cities;
  return cities.map((entry, i) =>
    i === index ? { ...entry, geonameId: id } : entry,
  );
};
