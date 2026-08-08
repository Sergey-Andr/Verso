"use client";
import React from "react";
import { useTranslation } from "react-i18next";
import dayjs from "@/utils/dayjs";
import { MOMENT_FORMAT } from "@/constants";
import { WeatherForecastData } from "@/types/forecast";
import { getCityClockFromDay } from "@/utils/cityTime";
import { isNightForDay } from "@/utils/dayNight";
import { getSegmentCodeAtHour } from "@/app/(pages)/Home/components/shared/Highcharts/components/WeatherTimeline";
import PairInvite from "@/app/(components)/CityPair/PairInvite";
import PairSide from "@/app/(components)/CityPair/PairSide";
import { useHomeCity } from "@/app/(components)/CityPair/useHomeCity";
import {
  findUpcomingPrecipitation,
  temperatureDifference,
} from "@/app/(components)/CityPair/utils/pairModel";

type CityPairProps = {
  forecast: WeatherForecastData;
  currentDay: string;
  city: string;
};

const PairSkeleton = () => (
  <div className="flex min-w-0 flex-1 animate-pulse items-center gap-3">
    <span aria-hidden className="h-12 w-12 shrink-0 rounded-full bg-white/10" />
    <span className="min-w-0 flex-1">
      <span aria-hidden className="block h-3 w-24 rounded bg-white/10" />
      <span aria-hidden className="mt-2 block h-6 w-32 rounded bg-white/10" />
    </span>
  </div>
);

const CityPair = ({ forecast, currentDay, city }: CityPairProps) => {
  const { t } = useTranslation();
  const home = useHomeCity();

  const day = forecast[currentDay];
  if (!day) return null;

  const { hour } = getCityClockFromDay(day);
  const hereCode = getSegmentCodeAtHour(day, hour) ?? day.weatherCode;
  const hereTemperature = day.temperature?.[hour] ?? day.maxTemperature;

  const homeWeather = home.weather;
  const homeReady = homeWeather?.status === "ready" ? homeWeather : null;
  const homeRole = home.city?.role;
  const homeCaption = homeRole
    ? homeRole.caption || t(`sidebar.role.category.${homeRole.category}`)
    : undefined;

  const upcoming = homeReady ? findUpcomingPrecipitation(home.week) : null;

  return (
    <div className="flex w-full flex-col gap-4">
      <h2 className="text-xs tracking-[0.12em] text-white/45 uppercase">
        {t("pair.title")}
      </h2>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <PairSide
          label={city}
          weatherCode={hereCode}
          temperature={hereTemperature}
          isNight={isNightForDay(day)}
        />

        <span
          aria-hidden
          className="h-px w-full shrink-0 bg-white/10 sm:h-12 sm:w-px"
        />

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {!home.city ? (
            <PairInvite variant={home.hasCityWithoutRole ? "role" : "add"} />
          ) : homeReady ? (
            <PairSide
              label={home.city.cityLabel}
              caption={homeCaption}
              weatherCode={homeReady.weatherCode}
              temperature={homeReady.temperature}
              isNight={homeReady.isNight}
              difference={temperatureDifference(
                hereTemperature,
                homeReady.temperature,
              )}
            />
          ) : homeWeather?.status === "error" ? (
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span
                aria-hidden
                className="h-12 w-12 shrink-0 rounded-full border border-white/15"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-white/60">
                  {home.city.cityLabel}
                </span>
                <span className="mt-0.5 block text-[13px] leading-4 text-white/45">
                  {t("pair.failed")}
                </span>
                <button
                  type="button"
                  onClick={home.retry}
                  className="text-soft-purple mt-1.5 cursor-pointer text-[13px] leading-4 font-semibold hover:text-white"
                >
                  {t("pair.retry")}
                </button>
              </span>
            </div>
          ) : (
            <PairSkeleton />
          )}

          {upcoming && home.city && (
            <p className="text-[13px] leading-4 text-white/55">
              {t(`pair.upcoming_${upcoming.kind}`, {
                place: home.city.cityLabel,
                day:
                  upcoming.daysAhead === 1
                    ? t("pair.tomorrow")
                    : t(
                        `pair.weekday_${dayjs(upcoming.date, MOMENT_FORMAT).day()}`,
                      ),
              })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default CityPair;
