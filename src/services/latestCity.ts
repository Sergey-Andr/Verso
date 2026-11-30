import { LATEST_CITY } from "@/constants";
import { setCookie } from "@/utils/store";

export type LatestCity = {
  id?: number;
  cityLabel: string;
  country?: string;
  lat: number | string;
  lon: number | string;
  labelLang?: string;
};

export const latestCityValue = ({
  id,
  cityLabel,
  country,
  lat,
  lon,
  labelLang,
}: LatestCity): string =>
  JSON.stringify({
    ...(typeof id === "number" ? { id } : {}),
    cityLabel,
    country,
    lat,
    lon,
    ...(labelLang ? { labelLang } : {}),
  });

export const rememberLatestCity = (city: LatestCity): void =>
  setCookie(LATEST_CITY, latestCityValue(city));
