import {
  CityRole,
  ROLE_CATEGORIES,
  RoleCategory,
  StoredCity,
} from "@/app/(components)/MyCities/types";
import {
  cityKey,
  readGeonameId,
} from "@/app/(components)/MyCities/utils/sameCity";
import { coarsenPoint } from "@/utils/coordinates";

export const CAPTION_MAX_LENGTH = 14;

const CATEGORY_ORDER: RoleCategory[] = [...ROLE_CATEGORIES];

export const canBeHome = (city: StoredCity) =>
  Boolean(city.role) && city.role?.category !== "mine";

export const withHomeMark = (cities: StoredCity[]): StoredCity[] => {
  const marked = cities.filter((city) => city.isHome && canBeHome(city));
  const home = marked.length === 1 ? marked[0] : cities.find(canBeHome);

  return cities.map((city) =>
    Boolean(city.isHome) === (city === home)
      ? city
      : { ...city, isHome: city === home },
  );
};

export const moveHome = (cities: StoredCity[], target: StoredCity) => {
  if (!canBeHome(target)) return cities;

  const key = cityKey(target);
  return cities.map((city) => ({ ...city, isHome: cityKey(city) === key }));
};

export const setRole = (
  cities: StoredCity[],
  target: StoredCity,
  role: CityRole,
) => {
  const key = cityKey(target);
  return withHomeMark(
    cities.map((city) => (cityKey(city) === key ? { ...city, role } : city)),
  );
};

export const sortCities = (cities: StoredCity[]): StoredCity[] => {
  const weight = (city: StoredCity) => {
    if (city.isHome) return -1;
    if (!city.role) return CATEGORY_ORDER.length;
    return CATEGORY_ORDER.indexOf(city.role.category);
  };

  return cities
    .map((city, order) => ({ city, order }))
    .sort((a, b) => weight(a.city) - weight(b.city) || a.order - b.order)
    .map((entry) => entry.city);
};

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const readRole = (value: any): CityRole | undefined => {
  const category = value?.category;
  if (!(ROLE_CATEGORIES as readonly string[]).includes(category))
    return undefined;

  const caption = typeof value?.caption === "string" ? value.caption.trim() : "";
  return caption
    ? { category, caption: caption.slice(0, CAPTION_MAX_LENGTH) }
    : { category };
};

export const readStoredCities = (raw: unknown): StoredCity[] => {
  if (!Array.isArray(raw)) return [];

  const cities = raw
    .filter(
      (item) =>
        typeof item?.cityLabel === "string" &&
        isFiniteNumber(item?.lat) &&
        isFiniteNumber(item?.lon),
    )
    .map((item) => {
      const city: StoredCity = coarsenPoint({
        cityLabel: item.cityLabel,
        lat: item.lat,
        lon: item.lon,
      });

      if (typeof item.country === "string") city.country = item.country;

      const geonameId = readGeonameId(item.geonameId);
      if (geonameId) city.geonameId = geonameId;

      const role = readRole(item.role);
      if (role) city.role = role;
      if (item.isHome === true) city.isHome = true;

      return city;
    });

  return withHomeMark(cities);
};
