"use client";
import React, { useMemo } from "react";
import dayjs from "@/utils/dayjs";
import { useTranslation } from "react-i18next";
import { DailyWeatherForecastData } from "@/types/forecast";
import { MOMENT_FORMAT } from "@/constants";
import { PEAK_TIME } from "@/app/(pages)/Home/constants/shared";
import {
  ChartMetricId,
  formatChartValue,
  METRICS_REGISTRY,
} from "@/metrics/registry";
import { getSeriesSafe } from "@/app/(pages)/Home/components/shared/Highcharts/utils/getSeriesSafe";
import { getCityClockFromDay } from "@/utils/cityTime";
import {
  dayHourMoment,
  dayMoment,
  type TemperatureMoment,
} from "@/utils/displayTemperature";

const pad = (n: number) => String(n).padStart(2, "0");

type Props = {
  day?: DailyWeatherForecastData;
  metric: ChartMetricId;
};

const ChartStats = ({ day, metric }: Props) => {
  const { t } = useTranslation();

  const stats = useMemo(() => {
    const def = METRICS_REGISTRY[metric];
    if (!day || !def?.getHourly) return null;
    const values = def.getHourly(day).slice(0, 24);
    if (!values.length) return null;

    const { hour: cityHour, todayKey } = getCityClockFromDay(day);
    const isToday = dayjs(day.date).format(MOMENT_FORMAT) === todayKey;
    const hourIndex = Math.min(isToday ? cityHour : PEAK_TIME, values.length - 1);

    let maxI = 0;
    let minI = 0;
    let sum = 0;
    values.forEach((v, i) => {
      if (v > values[maxI]) maxI = i;
      if (v < values[minI]) minI = i;
      sum += v;
    });
    const avg = sum / values.length;

    const fmt = (v: number, moment?: TemperatureMoment) =>
      formatChartValue(metric, v, t, moment);
    const dayHalf = (isNight: boolean): TemperatureMoment => ({
      latitude: day.lat,
      at: dayMoment(day.date),
      isNight,
    });
    const atHour = dayHourMoment(day, hourIndex);
    const atTime = (i: number) =>
      t("insights.at_time", { time: `${pad(i)}:00` });

    const cells: { k: string; v: string; s: string }[] = [
      {
        k: t("insights.day_max"),
        v: fmt(values[maxI], dayHalf(false)),
        s: atTime(maxI),
      },
      {
        k: t("insights.day_min"),
        v: fmt(values[minI], dayHalf(true)),
        s: atTime(minI),
      },
      { k: t("insights.day_avg"), v: fmt(avg), s: "" },
    ];

    const overlay = def.chart?.overlay;
    const overlayValues = overlay
      ? getSeriesSafe(day, overlay.field as any)
      : [];

    if (overlay && overlayValues.length) {
      cells.push({
        k: t(overlay.labelKey),
        v: fmt(
          overlayValues[Math.min(hourIndex, overlayValues.length - 1)],
          atHour,
        ),
        s: isToday ? t("insights.now") : atTime(hourIndex),
      });
    } else {
      cells.push({
        k: isToday ? t("insights.now") : t("insights.peak"),
        v: fmt(values[hourIndex], atHour),
        s: isToday ? "" : atTime(hourIndex),
      });
    }
    return cells;
  }, [day, metric, t]);

  if (!stats) return null;

  return (
    <div className="relative z-50 mt-3 grid grid-cols-2 gap-3 border-t border-[rgba(179,151,253,.12)] pt-3.5 md:grid-cols-4">
      {stats.map((cell) => (
        <div
          key={cell.k}
          className="group relative flex items-center justify-center text-left"
        >
          <div>
            <p className="text-[10.5px] font-bold tracking-[0.1em] text-white/40 uppercase">
              {cell.k}
            </p>
            <p className="mt-0.5 text-lg leading-6 font-bold">{cell.v}</p>
            <p className="text-[11px] leading-4 text-white/40">{cell.s}</p>
          </div>

          <div className="absolute right-0 h-4/5 w-px scale-150 bg-gradient-to-b from-white/0 via-white/15 to-white/0 group-last:hidden" />
        </div>
      ))}
    </div>
  );
};

export default ChartStats;
