import {
  placeQueryOf,
  translatePlaceNames,
  withPlaceName,
  type TranslatableItem,
} from "@/services/aiTranslate";
import { publish } from "@/providers/WebSocketProvider";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";
import { cityPagePath } from "@/constants";
import { Language } from "@/constants/i18n";

export type TranslatableCity = TranslatableItem & {
  needTranslate?: boolean;
};

export const resolveTranslatedCity = async <T extends TranslatableCity>(
  city: T,
  locale: string,
): Promise<T> => {
  if (!city.needTranslate) return city;

  try {
    const labels = await translatePlaceNames([placeQueryOf(city)], locale);
    const translated = withPlaceName(city, labels);
    if (translated === city) return city;
    return { ...translated, needTranslate: false };
  } catch {
    return city;
  }
};

export const translateCityInBackground = <T extends TranslatableCity>(
  city: T,
  locale: string,
  onTranslated: (translated: T) => void,
): void => {
  if (!city.needTranslate) return;

  void resolveTranslatedCity(city, locale).then((translated) => {
    if (translated.city !== city.city) onTranslated(translated);
  });
};

export const announceTranslatedCity = (
  city: {
    city: string;
    lat: number | string;
    lon: number | string;
    geonameId?: number;
  },
  lang: Language,
): void => {
  publish(CITY_LABEL, city.city);

  if (typeof window === "undefined") return;
  window.history.replaceState(
    null,
    "",
    cityPagePath(
      { name: city.city, geonameId: city.geonameId, lat: city.lat, lon: city.lon },
      lang,
    ),
  );
};
