"use server";
import { SITE_URL, USER_AGENT, cityPagePath } from "@/constants";
import { getCityClockFromWeather } from "@/utils/cityTime";
import { Metadata } from "next";
import React from "react";
import { fetchForecast, readForecastFreshness } from "@/services/forecast";
import { useTranslation } from "../../../../../../i18n.server";
import WeatherPage from "@/app/(pages)/Home/page.desktop";
import WeatherPageMobile from "@/app/(pages)/Home/page.mobile";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { WeatherForecastData } from "@/types/forecast";
import WeatherUnavailable from "@/app/(components)/WeatherUnavailable";
import {
  fetchCanonicalCityName,
  isSameCityName,
  parseCityAddress,
} from "@/services/cityAddress";
import { fetchCityPlace, placeLabel } from "@/services/cityPlace";
import { DEFAULT_LANGUAGE, LANGUAGES, toLanguage } from "@/constants/i18n";
import { coarsenPoint, isSensorPoint } from "@/utils/coordinates";

const leaveSensorPoint = (
  address: { city: string; lat: number; lon: number },
  raw: { lat: string; lon: string },
  language: string,
) => {
  if (!isSensorPoint(raw)) return;
  const point = coarsenPoint(address);
  redirect(
    cityPagePath(address.city, point.lat, point.lon, toLanguage(language)),
  );
};

export async function generateMetadata({ params }): Promise<Metadata> {
  const { city, lat, lon } = await params;
  const address = parseCityAddress(city, lat, lon);
  if (!address) notFound();
  const cityName = address.city;

  const { t, i18n } = await useTranslation();
  leaveSensorPoint(address, { lat, lon }, i18n.language);
  const lang = toLanguage(i18n.language);
  const plain = { interpolation: { escapeValue: false } };

  const [weather, place] = await Promise.all([
    fetchForecast({ lat: +lat, lon: +lon }).catch((e) => {
      console.error("city metadata: forecast unavailable:", e);
      return null as WeatherForecastData | null;
    }),
    fetchCityPlace({
      name: cityName,
      lat: address.lat,
      lon: address.lon,
      lang,
    }),
  ]);
  const placeText = placeLabel(cityName, place);
  const titledName = placeText
    ? t("city.name_in_place", { cityName, place: placeText, ...plain })
    : cityName;
  const canonical = `${SITE_URL}${cityPagePath(cityName, lat, lon, lang)}`;
  const languages = Object.fromEntries(
    LANGUAGES.map((code) => [
      code,
      `${SITE_URL}${cityPagePath(cityName, lat, lon, code)}`,
    ]),
  );
  const alternates = {
    canonical,
    languages: {
      ...languages,
      "x-default": `${SITE_URL}${cityPagePath(cityName, lat, lon, DEFAULT_LANGUAGE)}`,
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

  return {
    title: t("city.title", { cityName: titledName, ...plain }),
    description: t("city.description", {
      ...plain,
      cityName: titledName,
      maxTemperature: today.maxTemperature,
      minTemperature: today.minTemperature,
      feelsLike: today.feelsLike[currentHour],
      windSpeed: today.windSpeed[currentHour],
    }),
    robots: "index, follow",
    openGraph: {
      title: t("city.title", { cityName: titledName, ...plain }),
      description: t("city.description", {
        ...plain,
        cityName: titledName,
        maxTemperature: today.maxTemperature,
        minTemperature: today.minTemperature,
        feelsLike: today.feelsLike[currentHour],
        windSpeed: today.windSpeed[currentHour],
      }),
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
  const { city, country, lat, lon } = await params;
  const address = parseCityAddress(city, lat, lon);
  if (!address) notFound();

  const { i18n } = await useTranslation();
  leaveSensorPoint(address, { lat, lon }, i18n.language);
  const canonicalName = await fetchCanonicalCityName({
    lat: address.lat,
    lon: address.lon,
    lang: i18n.language,
  });
  if (canonicalName && !isSameCityName(canonicalName, address.city)) {
    redirect(cityPagePath(canonicalName, lat, lon, toLanguage(i18n.language)));
  }

  const deviceType = (await cookies()).get(USER_AGENT)?.value;
  const [weather, place] = await Promise.all([
    fetchForecast({ lat: +lat, lon: +lon }).catch((e) => {
      console.error("city page: forecast unavailable:", e);
      return null as WeatherForecastData | null;
    }),
    fetchCityPlace({
      name: address.city,
      lat: address.lat,
      lon: address.lon,
      lang: i18n.language,
    }),
  ]);
  const placeText = placeLabel(address.city, place) ?? undefined;
  const freshness = readForecastFreshness({ lat: +lat, lon: +lon });
  const fetchedAt = freshness?.fetchedAt;
  const isStale = freshness?.stale ?? false;

  if (!weather || !Object.keys(weather).length) {
    return <WeatherUnavailable city={address.city} />;
  }

  if (deviceType === "mobile") {
    return (
      <WeatherPageMobile
        weather={weather}
        lat={lat}
        lon={lon}
        city={address.city}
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
      country={decodeURIComponent(country ?? "")}
      city={address.city}
      place={placeText}
      fetchedAt={fetchedAt}
      isStale={isStale}
      lat={lat}
      lon={lon}
    />
  );
}
