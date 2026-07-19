import React from "react";
import Image from "next/image";
import dayjs from "@/utils/dayjs";
import { MOMENT_FORMAT } from "@/constants";
import { subscription } from "@/services/subscription";
import { DailyWeatherForecastData } from "@/types/forecast";
import { ACTIVE_DAY } from "@/app/(pages)/Home/constants/shared";
import { getDetailedIconName } from "@/utils/getWeatherIcon";
import { getCityClockFromDay } from "@/utils/cityTime";
import { isNightForDay } from "@/utils/dayNight";
import { getDayDisplayCode } from "@/app/(pages)/Home/components/shared/Highcharts/components/WeatherTimeline";

type ForecastDayCardProps = {
  day: DailyWeatherForecastData;
  selectedDay: string;
  t: any;
  i18n: any;
};

const ForecastDayCard = ({
  day,
  selectedDay,
  t,
  i18n,
}: ForecastDayCardProps) => {
  const handleClick = () => {
    subscription({
      key: ACTIVE_DAY,
      value: day.date,
    });
  };

  const { todayKey } = getCityClockFromDay(day);
  const isNight = isNightForDay(day);
  const displayCode = getDayDisplayCode(day) ?? day.weatherCode;
  const { code, sun } = getDetailedIconName(displayCode, isNight);

  const dayWeek = dayjs(day.date).locale(i18n.language).format("dd");
  const dateTime = dayjs(day.date, MOMENT_FORMAT).toISOString();
  const formattedDayWeek =
    day.date === todayKey
      ? t("week_forecast.today")
      : dayWeek.slice(0, 1).toUpperCase() + dayWeek.slice(1);

  return (
    <li className="group relative flex h-full w-24 rounded-full px-2.5 py-6 pb-12">
      <div className="relative z-60 flex h-full w-full flex-col items-center justify-between">
        <div className="flex w-full flex-col items-center">
          <h4 className="mb-3 text-lg leading-6">
            <time dateTime={dateTime}>{formattedDayWeek}</time>
          </h4>
          <div className="mb-11 h-0.5 w-[calc(100%+1.25rem)] bg-gradient-to-r from-white/0 via-white/40 to-white/0" />
          <div className="relative w-full">
            <Image
              src={`/weather/${code}.png`}
              alt={t(`weather.${displayCode}.description`)}
              width={80}
              height={80}
              className="relative z-10 h-fit w-full"
            />
            {sun && (
              <Image
                src={`/weather/${isNight ? "0.night" : "0"}.png`}
                alt=""
                aria-hidden
                width={40}
                height={40}
                loading="lazy"
                className="absolute -top-5 right-0 z-0 h-auto w-10 -rotate-15"
              />
            )}
          </div>
        </div>
        <span className="text-2xl">
          {Math.floor(day.maxTemperature)}
          °C
        </span>
      </div>
      <div className="absolute top-0 left-0 z-50 h-full w-full rounded-3xl shadow-[4px_4px_10px_rgba(0,0,0,0.25)]" />
      <button
        onClick={handleClick}
        className="absolute inset-0 z-100 h-full w-full cursor-pointer"
      />
      <div
        className={`surface-card absolute top-0 left-0 z-50 h-full w-full rounded-3xl duration-200 group-hover:border-white/70 ${selectedDay === day.date && "!border-white/70"}`}
      />
    </li>
  );
};

export default ForecastDayCard;
