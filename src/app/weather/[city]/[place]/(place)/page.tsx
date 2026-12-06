"use server";
import { SITE_URL, USER_AGENT, cityPagePath } from "@/constants";
import { getCityClockFromWeather } from "@/utils/cityTime";
import { shownTemperature } from "@/utils/displayTemperature";
import { Metadata } from "next";
import React from "react";
import { fetchForecast, readForecastFreshness } from "@/services/forecast";
import { useTranslation } from "@/../i18n.server";
import WeatherPage from "@/app/(pages)/Home/page.desktop";
import WeatherPageMobile from "@/app/(pages)/Home/page.mobile";
import { cookies } from "next/headers";
import { WeatherForecastData } from "@/types/forecast";
import WeatherUnavailable from "@/app/(components)/WeatherUnavailable";
import { placeLabel, placeOf } from "@/services/cityPlace";
import { translatePlaceRegion } from "@/services/cityPlace.server";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  Language,
} from "@/constants/i18n";
import { fetchPlaceById, writtenInInterface } from "@/services/placeLookup";
import {
  ResolvedPlace,
  forecastPointOf,
  resolvePlacePage,
} from "./placePage";

const resolve = async (params) => {
  const { city, place } = await params;
  return resolvePlacePage(city, place);
};

const placeTextOf = async ({ city, place, lang }: ResolvedPlace) => {
  if (!place) return null;
  const located = placeOf(
    {
      name: place.name,
      admin1: place.admin1,
      admin1_id: place.admin1Id,
      country: place.country,
      country_code: place.countryCode,
    },
    lang,
  );
  return placeLabel(city, await translatePlaceRegion(located, lang));
};

export async function generateMetadata({ params }): Promise<Metadata> {
  const resolved = await resolve(params);
  const { t } = await useTranslation();
  const plain = { interpolation: { escapeValue: false } };
  if (!resolved) {
    return { robots: "noindex, follow" };
  }

  const { city: cityName, placeId, lang } = resolved;
  const point = await forecastPointOf(resolved);
  const weather = await fetchForecast(point).catch((e) => {
    console.error("city metadata: forecast unavailable:", e);
    return null as WeatherForecastData | null;
  });
  const placeText = await placeTextOf(resolved);
  const titledName = placeText
    ? t("city.name_in_place", { cityName, place: placeText, ...plain })
    : cityName;
  const nameIn = Object.fromEntries(
    await Promise.all(
      LANGUAGES.map(async (code) => {
        if (code === lang) return [code, cityName];
        const other = await fetchPlaceById(placeId, code);
        return [
          code,
          other.kind === "found" && writtenInInterface(other.place.name, code)
            ? other.place.name
            : cityName,
        ];
      }),
    ),
  ) as Record<Language, string>;
  const pathIn = (code: Language) =>
    `${SITE_URL}${cityPagePath({ name: nameIn[code], geonameId: placeId }, code)}`;
  const canonical = pathIn(lang);
  const alternates = {
    canonical,
    languages: {
      ...Object.fromEntries(LANGUAGES.map((code) => [code, pathIn(code)])),
      "x-default": pathIn(DEFAULT_LANGUAGE),
    },
  };

  const { hour: currentHour, todayKey: currentDay } = getCityClockFromWeather(
    weather ?? {},
  );
  const today = weather
    ? (weather[currentDay] ?? Object.values(weather)[0])
    : undefined;

  if (!today) {
    return {
      title: t("city.title", { cityName: titledName, ...plain }),
      robots: "noindex, follow",
      alternates,
    };
  }

  const description = t("city.description", {
    ...plain,
    cityName: titledName,
    maxTemperature: shownTemperature(today.maxTemperature, today.date),
    minTemperature: shownTemperature(today.minTemperature, today.date),
    feelsLike: shownTemperature(today.feelsLike[currentHour], today.date),
    windSpeed: today.windSpeed[currentHour],
  });

  return {
    title: t("city.title", { cityName: titledName, ...plain }),
    description,
    robots: "index, follow",
    openGraph: {
      title: t("city.title", { cityName: titledName, ...plain }),
      description,
      images: [
        {
          url: "/web-app-manifest-512x512.png",
          width: 512,
          height: 512,
          alt: "Verso",
        },
      ],
      url: canonical,
      siteName: "Verso",
      type: "website",
      locale: lang,
    },
    alternates,
  };
}

export default async function WeatherContent({ params }) {
  const resolved = await resolve(params);
  if (!resolved) {
    const { city } = await params;
    return <WeatherUnavailable city={decodeURIComponent(city)} />;
  }

  const { city } = resolved;
  const { lat, lon } = await forecastPointOf(resolved);
  const deviceType = (await cookies()).get(USER_AGENT)?.value;
  const weather = await fetchForecast({ lat, lon }).catch((e) => {
    console.error("city page: forecast unavailable:", e);
    return null as WeatherForecastData | null;
  });
  const placeText = (await placeTextOf(resolved)) ?? undefined;
  const freshness = readForecastFreshness({ lat, lon });
  const fetchedAt = freshness?.fetchedAt;
  const isStale = freshness?.stale ?? false;

  if (!weather || !Object.keys(weather).length) {
    return <WeatherUnavailable city={city} />;
  }

  if (deviceType === "mobile") {
    return (
      <WeatherPageMobile
        weather={weather}
        lat={lat}
        lon={lon}
        city={city}
        place={placeText}
        isFirstEnter={false}
        fetchedAt={fetchedAt}
        isStale={isStale}
      />
    );
  }

  return (
    <WeatherPage
      weather={weather}
      country={resolved.place?.country ?? ""}
      city={city}
      place={placeText}
      fetchedAt={fetchedAt}
      isStale={isStale}
      lat={lat}
      lon={lon}
    />
  );
}
