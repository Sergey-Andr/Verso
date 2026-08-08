import { StoredCity } from "@/app/(Header)/components/SidebarMyCities/types";

const SAME_POINT_KM = 1.5;
const SAME_NAME_KM = 30;
const KM_PER_DEGREE = 111;

export const cityKey = (city: Pick<StoredCity, "lat" | "lon">) =>
  `${city.lat},${city.lon}`;

const distanceKm = (a: StoredCity, b: StoredCity) => {
  const midLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dLat = (a.lat - b.lat) * KM_PER_DEGREE;
  const dLon = (a.lon - b.lon) * KM_PER_DEGREE * Math.cos(midLat);
  return Math.hypot(dLat, dLon);
};

const normalizeLabel = (value?: string) =>
  (value ?? "").trim().toLocaleLowerCase();

const sameCountry = (a: StoredCity, b: StoredCity) =>
  !a.country || !b.country || a.country === b.country;

export const sameCity = (a: StoredCity, b: StoredCity) => {
  if (!sameCountry(a, b)) return false;

  const km = distanceKm(a, b);
  if (km <= SAME_POINT_KM) return true;
  if (km > SAME_NAME_KM) return false;

  const labelA = normalizeLabel(a.cityLabel);
  const labelB = normalizeLabel(b.cityLabel);
  return Boolean(labelA) && labelA === labelB;
};
