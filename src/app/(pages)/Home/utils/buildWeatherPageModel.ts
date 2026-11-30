"use client";
import { WeatherPageProps } from "@/app/(pages)/Home/types";
import { getCityClockFromWeather } from "@/utils/cityTime";
import { TFunction } from "i18next";
import { SITE_URL } from "@/constants";
import {
  dayHourMoment,
  shownDayMax,
  shownDayMin,
  shownTemperature,
} from "@/utils/displayTemperature";

export function buildWeatherPageModel({
  city: cityName,
  place,
  weather,
  lat,
  lon,
  t,
  language,
}: Omit<WeatherPageProps, "isFirstEnter" | "country"> & {
  t: TFunction<"translation", undefined>;
  language: string;
}) {
  const city = place
    ? t("city.name_in_place", {
        cityName,
        place,
        interpolation: { escapeValue: false },
      })
    : cityName;

  const { hour: currentHour, todayKey: currentDay } =
    getCityClockFromWeather(weather);

  const days = Object.values(weather)
    .map((d) => d.date)
    .sort((a, b) => (a < b ? -1 : 1));

  const startISO = days[0].slice(0, 10);
  const endISO = days[days.length - 1].slice(0, 10);

  const safe = weather[currentDay] ?? weather[days[0]];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: t(`jsonld.name`, { city }),
    description: safe
      ? t("jsonld.description.full", {
          city,
          daysCount: days.length - 1,
          minTemp: shownDayMin(safe.minTemperature, safe.lat, safe.date),
          maxTemp: shownDayMax(safe.maxTemperature, safe.lat, safe.date),
          feelsLike: shownTemperature(
            safe.feelsLike[currentHour],
            dayHourMoment(safe, currentHour),
          ),
          windSpeed: safe.windSpeed[currentHour],
        })
      : t("jsonld.description.fallback", { city }),
    temporalCoverage: `${startISO}/${endISO}`,
    spatialCoverage: {
      "@type": "Place",
      name: city,
      geo: { "@type": "GeoCoordinates", latitude: lat, longitude: lon },
    },
    keywords: t("jsonld.keywords", { returnObjects: true, city }) as string[],
    variableMeasured: t("jsonld.variableMeasured", {
      returnObjects: true,
    }) as string[],
    publisher: {
      "@type": "Organization",
      name: "Verso",
      url: SITE_URL,
    },
    inLanguage: language,
  };

  return { jsonLd, currentDay, currentHour };
}
