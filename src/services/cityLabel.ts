import { translateBatch } from "@/services/aiTranslate";
import { publish } from "@/providers/WebSocketProvider";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";
import { cityPagePath } from "@/constants";
import { Language } from "@/constants/i18n";

export type TranslatableCity = {
  city: string;
  country?: string;
  admin?: string;
  needTranslate?: boolean;
};

export const resolveTranslatedCity = async <T extends TranslatableCity>(
  city: T,
  locale: string,
): Promise<T> => {
  if (!city.needTranslate) return city;

  const key = `${city.city}|${city.country ?? ""}|${city.admin ?? ""}`;

  try {
    const map = await translateBatch([key], locale);
    const translated = map[key];
    if (!translated) return city;

    return {
      ...city,
      city: translated.city || city.city,
      country: translated.country || city.country,
      admin: translated.admin || city.admin,
      needTranslate: false,
    };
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
