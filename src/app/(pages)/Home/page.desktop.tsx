"use client";
import React, { useMemo, useState } from "react";
import MainInfo from "@/app/(pages)/Home/components/desktop/MainInfo";
import MainBackgroundLayer from "@/app/(components)/MainBackgroundLayer";
import WeekForecastList from "@/app/(pages)/Home/components/desktop/WeekForecast/WeekForecastList";
import { WeatherPageProps } from "@/app/(pages)/Home/types";
import { useTranslation } from "react-i18next";
import { useSubscription } from "@/providers/WebSocketProvider";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";
import { buildWeatherPageModel } from "@/app/(pages)/Home/utils/buildWeatherPageModel";
import dynamic from "next/dynamic";

const DayHighchartsMetrics = dynamic(
  () => import("@/app/(pages)/Home/components/shared/Highcharts"),
  {
    ssr: false,
    loading: () => (
      <div className="loader top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
    ),
  },
);
const DayHighlight = dynamic(
  () => import("@/app/(pages)/Home/components/shared/DayHighlight"),
  {
    ssr: false,
  },
);

function WeatherPage({
  weather,
  lon,
  lat,
  city,
  isFirstEnter = false,
}: WeatherPageProps) {
  const [liveCity, setLiveCity] = useState(city);
  const { t, i18n } = useTranslation();

  useSubscription(CITY_LABEL, (v) => setLiveCity(v));

  const { jsonLd, currentDay } = useMemo(
    () =>
      buildWeatherPageModel({
        weather,
        city,
        lat,
        lon,
        t,
        language: i18n.language,
      }),
    [weather, city, lat, lon, t, i18n.language],
  );

  return (
    <div className="flex h-fit w-full flex-col text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="flex w-full flex-col items-center gap-11 sm:items-start">
        {/* Ряд 1: неделя (1,1) · главный блок с домом (1,2) */}
        <div className="flex h-[26.5rem] w-full gap-11">
          <section className="relative flex h-full w-[30rem] shrink-0 flex-col overflow-hidden rounded-3xl p-6">
            <WeekForecastList forecast={weather} currentDay={currentDay} />
            <MainBackgroundLayer />
          </section>
          <section className="relative min-w-0 flex-1 overflow-hidden rounded-3xl p-6">
            <MainInfo
              forecast={weather}
              city={liveCity}
              currentDay={currentDay}
              isFirstEnter={isFirstEnter}
            />
            <MainBackgroundLayer />
          </section>
        </div>
        {/* Ряд 2: почасовой график (2,1) · главное за день (2,2) */}
        <div className="flex min-h-[24.125rem] w-full items-stretch gap-11">
          <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl p-6">
            <DayHighchartsMetrics
              forecast={weather}
              city={liveCity}
              currentDay={currentDay}
            />
            <MainBackgroundLayer />
          </section>
          <section className="relative flex w-[30rem] shrink-0 flex-col overflow-hidden rounded-3xl p-6">
            <DayHighlight
              forecast={weather}
              currentDay={currentDay}
              variant="narrow"
            />
            <MainBackgroundLayer />
          </section>
        </div>
      </main>
    </div>
  );
}

export default WeatherPage;
