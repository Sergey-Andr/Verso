import { fetchCityPlace, type CityPlace } from "@/services/cityPlace";
import { needsTranslation } from "@/app/api/translate/place/labels";
import { regionLabelOnServer } from "@/app/api/translate/place/server";

export const fetchTranslatedCityPlace = async (args: {
  name: string;
  lat: number;
  lon: number;
  lang: string;
}): Promise<CityPlace | null> => {
  const place = await fetchCityPlace(args);
  const lang = args.lang === "ru" ? "ru" : args.lang === "uk" ? "uk" : null;
  if (!place?.region || !place.regionId || !lang || !needsTranslation(place.region, lang))
    return place;
  const region = await regionLabelOnServer(
    { id: place.regionId, name: place.region, countryCode: place.countryCode },
    lang,
  );
  return region ? { ...place, region } : place;
};
