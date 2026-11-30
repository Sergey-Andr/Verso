"use client";
import React, { memo } from "react";
import Image from "next/image";
import { useTranslation } from "react-i18next";
import { WeatherForecastData } from "@/types/forecast";
import { getDetailedIconName } from "@/utils/getWeatherIcon";
import { getCityClockFromDay } from "@/utils/cityTime";
import { isNightForDay } from "@/utils/dayNight";
import {
  dayMoment,
  shownTemperature,
} from "@/utils/displayTemperature";
import { PRECIP_GLYPHS, codeToGlyph, getDayDisplayCode, getSegmentCodeAtHour } from "@/utils/daySegments";
import cx from "clsx";

type Props = {
  weather: WeatherForecastData;
  activeDay: string;
};

const toNums = (raw: unknown): number[] =>
  Array.isArray(raw) ? raw.map(Number).filter(Number.isFinite) : [];

const ACCENT: Record<string, string> = {
  rain: "#4fc6e0",
  snow: "#9fd8f5",
  thunder: "#b48bff",
  "clear-day": "#f5c451",
  "clear-night": "#c9bef5",
  "partly-day": "#f0cf8a",
  "partly-night": "#c9bef5",
  cloud: "#c9bef5",
  fog: "#b9b6cf",
};

const WeatherHighlight = ({ weather, activeDay }: Props) => {
  const { t } = useTranslation();
  const day = weather[activeDay];
  if (!day) return null;

  const { hour: cityHour, todayKey } = getCityClockFromDay(day);
  const isToday = day.date === todayKey;
  const code = isToday
    ? (getSegmentCodeAtHour(day, cityHour) ?? day.weatherCode)
    : (getDayDisplayCode(day) ?? day.weatherCode);
  const isNight = isNightForDay(day);
  const glyph = codeToGlyph(code, isNight);
  const desc = t(`weather.${code}.description`);
  const accent = ACCENT[glyph] ?? "#c9bef5";
  const isPrecip = PRECIP_GLYPHS.includes(glyph);

  const precip = Math.floor(Number(day.precipitation) || 0);
  const sum = Math.floor(Number(day.precipitationSum) || 0);
  const hours = Math.floor(Number(day.precipitationHours) || 0);
  const temps = toNums(day.temperature);
  const max = temps.length
    ? shownTemperature(Math.max(...temps), dayMoment(day))
    : null;
  const min = temps.length
    ? shownTemperature(Math.min(...temps), dayMoment(day))
    : null;

  const { sun, code: weatherCode } = getDetailedIconName(code, isNight);

  return (
    <section
      aria-label={desc}
      className="surface-card relative z-50 mb-4 flex w-full items-center justify-between overflow-hidden rounded-3xl p-4"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(90deg, ${accent}22, transparent 62%)`,
        }}
      />
      <div className="relative z-10 flex items-center gap-3">
        <Image
          src={`/weather/${weatherCode}.png`}
          alt=""
          aria-hidden
          width={40}
          height={40}
          loading="lazy"
          className="h-auto w-10 shrink-0"
        />
        <Image
          src={`/weather/${isNight ? "0.night" : "0"}.png`}
          alt=""
          aria-hidden
          width="40"
          height="40"
          loading="lazy"
          className={cx(
            "absolute top-0 -z-1 translate-x-1/4 -rotate-15",
            !sun && "hidden",
            isNight ? "-translate-y-1/2" : "-translate-y-5/12",
          )}
        />
        <span className="text-[15px]">{desc}</span>
      </div>
      <div className="relative z-10 shrink-0 text-right">
        {isPrecip ? (
          <>
            <p
              className="text-2xl leading-6 font-semibold"
              style={{ color: accent }}
            >
              {precip}%
            </p>
            <p className="mt-0.5 text-[11px] text-white/60">
              {sum}&nbsp;{t("measures.mm")} · {hours}&nbsp;
              {t("metrics.precipitation_hours_metric")}.
            </p>
          </>
        ) : (
          <>
            <p className="text-2xl leading-6 font-semibold">
              {max != null ? `${max}°` : "—"}
            </p>
            <p className="mt-0.5 text-[11px] text-white/60">
              {t("insights.short.min", { defaultValue: "мін" })}{" "}
              {min != null ? `${min}°` : "—"}
            </p>
          </>
        )}
      </div>
    </section>
  );
};

export default memo(WeatherHighlight);
