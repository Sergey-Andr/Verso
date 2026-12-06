import { CITIES } from "@/constants/apiRequests";
import type { NameIndex } from "@/app/api/cities/search/nameIndex";
import { nearestPlaceIdIn, sameNamePlaceIdIn } from "@/services/placeLookup";
import {
  type IpCityTable,
  lookupPlace,
} from "@/middleware/firstCity/ipCityTable";

export type FirstCity = {
  lat: number;
  lon: number;
  cityEn: string;
  country: string;
  geonameId?: number;
};

export const DEV_IP = "91.215.68.156";

export const FALLBACK_FIRST_CITY: FirstCity = {
  lat: CITIES[0].lat,
  lon: CITIES[0].lon,
  cityEn: CITIES[0].id,
  country: CITIES[0].iso2,
};

export const firstCityFor = (
  table: IpCityTable | null,
  ip: string | null,
): FirstCity | null => {
  if (!table || !ip) return null;
  const place = lookupPlace(table, ip);
  if (!place) return null;
  return {
    lat: place.lat,
    lon: place.lon,
    cityEn: place.city,
    country: place.country,
  };
};

export const firstCityPlaceId = (
  index: NameIndex | null,
  city: Pick<FirstCity, "lat" | "lon" | "cityEn">,
): number | undefined => {
  if (!index) return undefined;
  return (
    sameNamePlaceIdIn(index, city.lat, city.lon, city.cityEn) ??
    nearestPlaceIdIn(index, city.lat, city.lon) ??
    undefined
  );
};
