import React from "react";
import { WeatherForecastData } from "@/types/forecast";
import Image from "next/image";
import dayjs from "@/utils/dayjs";
import {
  motion,
  MotionValue,
  useMotionTemplate,
  useTransform,
} from "framer-motion";
import { subscription } from "@/services/subscription";
import { ACTIVE_DAY } from "@/app/(pages)/Home/constants/shared";
import { getDetailedIconName } from "@/utils/getWeatherIcon";
import { isNightForDay } from "@/utils/dayNight";
import { dayHourMoment, shownTemperature } from "@/utils/displayTemperature";
import { getDayDisplayCode, getSegmentCodeAtHour } from "@/utils/daySegments";
import { getCityClockFromDay } from "@/utils/cityTime";
import cx from "clsx";
import { useTranslation } from "react-i18next";

type WeekForecastCardProps = {
  day: WeatherForecastData[number];
  panelLagY: MotionValue<number>;
  currentHour: number;
  activeDay: string;
  mainWeatherOpacity: MotionValue<number>;
};

const WeeklyCard = ({
  day,
  panelLagY,
  currentHour,
  activeDay,
  mainWeatherOpacity,
}: WeekForecastCardProps) => {
  const { t, i18n } = useTranslation();
  const handleClick = () => {
    subscription({
      key: ACTIVE_DAY,
      value: day.date,
    });
  };

  const brightnessMv = useTransform(mainWeatherOpacity, (v) =>
    v * 100 < 5 ? "125%" : "135%",
  );
  const filterMv = useMotionTemplate`brightness(${brightnessMv}) contrast(115%)`;
  const isNight = isNightForDay(day);
  const { todayKey } = getCityClockFromDay(day);
  const displayCode =
    day.date === todayKey
      ? (getSegmentCodeAtHour(day, currentHour) ?? day.weatherCode)
      : (getDayDisplayCode(day) ?? day.weatherCode);
  const { code, sun } = getDetailedIconName(displayCode, isNight);

  return (
    <motion.div
      className="flex h-full w-full flex-col items-center px-2 py-4"
      style={{
        y: panelLagY,
      }}
    >
      <h3 className="z-50 mb-3 text-base font-bold uppercase">
        {dayjs(day.date).locale(i18n.language).format("dd")}
      </h3>
      <Image
        src={`/weather/${code}.png`}
        alt={t(`weather.${displayCode}.description`)}
        width="32"
        height="32"
        loading="lazy"
        className="relative z-50"
      />
      <Image
        src={`/weather/${isNight ? "0.night" : "0"}.png`}
        alt=""
        aria-hidden
        width="32"
        height="32"
        loading="lazy"
        className={cx(
          "relative z-40 translate-x-1/6 -rotate-15",
          !sun && "hidden",
          isNight ? "-top-4 -translate-y-full" : "-top-2.5 -translate-y-full",
        )}
      />
      {day.precipitation > 0 && (
        <span className="text-deep-blue text-md absolute top-1/2 z-50 font-bold">
          {Math.floor(day.precipitation)}%
        </span>
      )}
      <span className="absolute bottom-4 z-50 text-xl">
        {shownTemperature(
          day.temperature[currentHour],
          dayHourMoment(day, currentHour),
        )}
      </span>
      <button
        onClick={handleClick}
        className="absolute inset-0 z-100 h-full w-full"
      />
      <motion.div
        style={{
          filter:
            activeDay === day.date
              ? filterMv
              : "brightness(100%) contrast(110%)",
        }}
        className={cx(
          "absolute top-0 left-0 isolate z-30 h-full w-full rounded-2xl backdrop-blur-lg",
          activeDay === day.date
            ? "bg-violet/30 border border-[rgba(179,151,253,0.55)] shadow-[0_0_16px_2px_rgba(139,92,246,0.34)]"
            : "surface-card",
        )}
      />
    </motion.div>
  );
};

export default WeeklyCard;
