import React from "react";
import Image from "next/image";
import cx from "clsx";
import dayjs from "@/utils/dayjs";
import { MOMENT_FORMAT } from "@/constants";
import { subscription } from "@/services/subscription";
import { DailyWeatherForecastData } from "@/types/forecast";
import { ACTIVE_DAY } from "@/app/(pages)/Home/constants/shared";
import { getDetailedIconName } from "@/utils/getWeatherIcon";

type ForecastDayRowProps = {
  day: DailyWeatherForecastData;
  selectedDay: string;
  t: any;
  i18n: any;
};

/* Строка вертикального недельного списка: день · иконка+осадки · макс/мин */
const ForecastDayRow = ({ day, selectedDay, t, i18n }: ForecastDayRowProps) => {
  const handleClick = () => {
    subscription({
      key: ACTIVE_DAY,
      value: day.date,
    });
  };

  const isNight = day.isDay?.[dayjs().hour()] === 0;
  const { code, sun } = getDetailedIconName(day.weatherCode, isNight);

  const dayWeek = dayjs(day.date).locale(i18n.language).format("dd");
  const dateTime = dayjs(day.date, MOMENT_FORMAT).toISOString();
  const formattedDayWeek =
    dayWeek === dayjs().locale(i18n.language).format("dd")
      ? t("week_forecast.today")
      : dayWeek.slice(0, 1).toUpperCase() + dayWeek.slice(1);
  const formattedDate = dayjs(day.date, MOMENT_FORMAT)
    .locale(i18n.language)
    .format("DD.MM");

  const precipitation = Math.floor(day.precipitation ?? 0);
  const isSelected = selectedDay === day.date;

  return (
    <li className="group relative flex-1">
      <button
        type="button"
        onClick={handleClick}
        className="relative z-10 grid w-full cursor-pointer grid-cols-[5.5rem_4rem_1fr] items-center gap-2 rounded-2xl px-3 py-1.5 text-left"
      >
        <span className="min-w-0">
          <time
            dateTime={dateTime}
            className="block truncate text-base leading-5"
          >
            {formattedDayWeek}
          </time>
          <span className="block text-xs leading-4 text-white/50">
            {formattedDate}
          </span>
        </span>

        <span className="flex items-center gap-1.5">
          <span className="relative h-9 w-9 shrink-0">
            <Image
              src={`/weather/${code}.png`}
              alt={t(`weather.${day.weatherCode}.description`)}
              width={36}
              height={36}
              className="relative z-10 h-9 w-9 object-contain"
            />
            {sun && (
              <Image
                src={`/weather/${isNight ? "0.night" : "0"}.png`}
                alt=""
                aria-hidden
                width={16}
                height={16}
                loading="lazy"
                className="absolute -top-1.5 -right-1 z-0 h-auto w-4 -rotate-15"
              />
            )}
          </span>
          {precipitation > 0 && (
            <span className="text-deep-blue text-xs font-semibold">
              {precipitation}%
            </span>
          )}
        </span>

        <span className="flex items-baseline justify-end gap-1.5 pr-1">
          <span className="text-xl leading-6 font-semibold">
            {Math.floor(day.maxTemperature)}°
          </span>
          <span className="text-sm text-white/50">
            /{Math.floor(day.minTemperature)}°
          </span>
        </span>
      </button>
      <div
        className={cx(
          "surface-card absolute inset-0 rounded-2xl duration-200",
          isSelected
            ? "!border-white/70"
            : "opacity-0 group-hover:opacity-100",
        )}
      />
    </li>
  );
};

export default ForecastDayRow;
