import { LATEST_CITY } from "@/constants";
import { setCookie } from "@/utils/store";
import { StoredCity } from "@/app/(components)/MyCities/types";
import { readGeonameId } from "@/app/(components)/MyCities/utils/sameCity";
import { coarsenPoint } from "@/utils/coordinates";

export type LatestCity = Pick<
  StoredCity,
  "cityLabel" | "country" | "lat" | "lon" | "geonameId"
> & { labelLang?: string };

export const latestCityValue = (city: LatestCity): string => {
  const geonameId = readGeonameId(city.geonameId);
  return JSON.stringify({
    cityLabel: city.cityLabel,
    country: city.country,
    lat: city.lat,
    lon: city.lon,
    ...(geonameId ? { geonameId } : {}),
    ...(city.labelLang ? { labelLang: city.labelLang } : {}),
  });
};

export const rememberLatestCity = (city: LatestCity): void =>
  setCookie(LATEST_CITY, latestCityValue(city));

export const parseLatestCity = (parsed: any): StoredCity | null => {
  if (!parsed?.lat || !parsed?.lon) return null;
  const city: StoredCity = coarsenPoint({
    cityLabel: parsed.cityLabel || parsed.cityEn || "",
    country: parsed.country,
    lat: +parsed.lat,
    lon: +parsed.lon,
  });
  const geonameId = readGeonameId(parsed.geonameId);
  if (geonameId) city.geonameId = geonameId;
  return city;
};
