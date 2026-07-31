"use server";
import { SITE_URL, USER_AGENT, cityPagePath } from "@/constants";
import { getCityClockFromWeather } from "@/utils/cityTime";
import { Metadata } from "next";
import React from "react";
import { fetchForecast } from "@/services/forecast";
import { useTranslation } from "../../../../../../i18n.server";
import WeatherPage from "@/app/(pages)/Home/page.desktop";
import WeatherPageMobile from "@/app/(pages)/Home/page.mobile";
import { cookies, headers } from "next/headers";
import { WeatherForecastData } from "@/types/forecast";
import WeatherUnavailable from "@/app/(components)/WeatherUnavailable";

export async function generateMetadata({ params }): Promise<Metadata> {
  const { city, lat, lon } = await params;
  const cityName = decodeURIComponent(city);

  let weather: WeatherForecastData | null = null;
  try {
    weather = await fetchForecast({
      lat: +lat,
      lon: +lon,
    });
  } catch (e) {
    console.error("city metadata: forecast unavailable:", e);
  }

  const { t } = await useTranslation();

  const { hour: currentHour, todayKey: currentDay } = getCityClockFromWeather(
    weather ?? {},
  );
  const today = weather
    ? (weather[currentDay] ?? Object.values(weather)[0])
    : undefined;

  if (!today) {
    return {
      title: t("city.title", { cityName }),
      robots: "noindex, follow",
      alternates: {
        canonical: `${SITE_URL}${cityPagePath(cityName, lat, lon)}`,
      },
    };
  }

  return {
    title: t("city.title", { cityName }),
    description: t("city.description", {
      maxTemperature: today.maxTemperature,
      minTemperature: today.minTemperature,
      feelsLike: today.feelsLike[currentHour],
      windSpeed: today.windSpeed[currentHour],
    }),
    robots: "index, follow",
    openGraph: {
      title: t("city.title", { cityName }),
      description: t("city.description", {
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
      url: `${SITE_URL}${cityPagePath(cityName, lat, lon)}`,
      siteName: "Verso",
      type: "website",
    },
    alternates: {
      canonical: `${SITE_URL}${cityPagePath(cityName, lat, lon)}`,
    },
  };
}

export default async function WeatherContent({ params }) {
  const { city, country, lat, lon } = await params;
  const deviceType = (await cookies()).get(USER_AGENT)?.value;
  let weather: WeatherForecastData | null = null;
  try {
    weather = await fetchForecast({
      lat: +lat,
      lon: +lon,
    });
  } catch (e) {
    console.error("city page: forecast unavailable:", e);
  }

  if (!weather || !Object.keys(weather).length) {
    return <WeatherUnavailable city={decodeURIComponent(city)} />;
  }

  if (deviceType === "mobile") {
    return (
      <WeatherPageMobile
        weather={weather}
        lat={lat}
        lon={lon}
        city={decodeURIComponent(city)}
        isFirstEnter={false}
      />
    );
  }

  return (
    <WeatherPage
      weather={weather}
      country={decodeURIComponent(country)}
      city={decodeURIComponent(city)}
      lat={lat}
      lon={lon}
    />
  );
}
