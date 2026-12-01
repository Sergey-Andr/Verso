"use server";
import { SITE_URL, USER_AGENT, cityPagePath } from "@/constants";
import { getCityClockFromWeather } from "@/utils/cityTime";
import { Metadata } from "next";
import React from "react";
import { fetchForecast, readForecastFreshness } from "@/services/forecast";
import { useTranslation } from "../../../../../../i18n.server";
import WeatherPage from "@/app/(pages)/Home/page.desktop";
import WeatherPageMobile from "@/app/(pages)/Home/page.mobile";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { WeatherForecastData } from "@/types/forecast";
import WeatherUnavailable from "@/app/(components)/WeatherUnavailable";
import {
  fetchCanonicalCityName,
  isSameCityName,
  parsePlaceAddress,
} from "@/services/cityAddress";
import { placeLabel, placeOf } from "@/services/cityPlace";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  Language,
  toLanguage,
} from "@/constants/i18n";
import {
  GeonamesPlace,
  fetchPlaceById,
  indexedPoint,
} from "@/services/placeLookup";

type Resolved = {
  city: string;
  placeId: number;
  lang: Language;
  lat: number;
  lon: number;
  place: GeonamesPlace | null;
};

const CYRILLIC = /\p{Script=Cyrillic}/u;
const LATIN = /\p{Script=Latin}/u;

const writtenInInterface = (name: string, lang: Language) =>
  lang === "en"
    ? !CYRILLIC.test(name)
    : CYRILLIC.test(name) && !LATIN.test(name);

const resolve = async (params): Promise<Resolved | null> => {
  const { city, place } = await params;
  const address = parsePlaceAddress(city, place);
  if (!address) notFound();

  const { i18n } = await useTranslation();
  const lang = toLanguage(i18n.language);
  const lookup = await fetchPlaceById(address.placeId, lang);
  if (lookup.kind === "missing") notFound();
  if (lookup.kind === "found") {
    return {
      ...address,
      lang,
      lat: lookup.place.latitude,
      lon: lookup.place.longitude,
      place: lookup.place,
    };
  }

  const point = indexedPoint(address.placeId);
  if (!point) return null;
  return {
    ...address,
    lang,
    lat: point.latitude,
    lon: point.longitude,
    place: null,
  };
};

const canonicalNameOf = async ({ place, lat, lon, lang }: Resolved) => {
  if (place && writtenInInterface(place.name, lang)) return place.name;
  return fetchCanonicalCityName({ lat, lon, lang });
};

const placeTextOf = ({ city, place }: Resolved) =>
  place
    ? placeLabel(
        city,
        placeOf({ name: place.name, admin1: place.admin1, country: place.country }),
      )
    : null;

export async function generateMetadata({ params }): Promise<Metadata> {
  const resolved = await resolve(params);
  const { t } = await useTranslation();
  const plain = { interpolation: { escapeValue: false } };
  if (!resolved) {
    return { robots: "noindex, follow" };
  }

  const { city: cityName, placeId, lang, lat, lon } = resolved;
  const weather = await fetchForecast({ lat, lon }).catch((e) => {
    console.error("city metadata: forecast unavailable:", e);
    return null as WeatherForecastData | null;
  });
  const placeText = placeTextOf(resolved);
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
    maxTemperature: today.maxTemperature,
    minTemperature: today.minTemperature,
    feelsLike: today.feelsLike[currentHour],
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

  const { city, placeId, lang, lat, lon } = resolved;
  const canonicalName = await canonicalNameOf(resolved);
  if (canonicalName && !isSameCityName(canonicalName, city)) {
    redirect(cityPagePath({ name: canonicalName, geonameId: placeId }, lang));
  }

  const deviceType = (await cookies()).get(USER_AGENT)?.value;
  const weather = await fetchForecast({ lat, lon }).catch((e) => {
    console.error("city page: forecast unavailable:", e);
    return null as WeatherForecastData | null;
  });
  const placeText = placeTextOf(resolved) ?? undefined;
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
