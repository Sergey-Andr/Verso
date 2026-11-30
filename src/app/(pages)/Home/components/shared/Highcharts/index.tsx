"use client";

import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import HighchartsReact from "highcharts-react-official";
import dayjs from "@/utils/dayjs";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import { HighchartsOptionsProps, options } from "./options";
import {
  DayHighchartsMetricsProps,
  HC,
  MetricKey,
} from "@/app/(pages)/Home/components/shared/Highcharts/types";
import {
  METRICS,
  TIMESTAMP_24H,
} from "@/app/(pages)/Home/components/shared/Highcharts/constants";
import { useHighchartsModel } from "@/app/(pages)/Home/components/shared/Highcharts/hooks/useHighchartsModel";
import { getMetricUnitText } from "@/metrics/registry";
import { publish, useSubscription } from "@/providers/WebSocketProvider";
import { CHOSEN_METRIC } from "@/app/(pages)/Home/constants/shared";
import WeatherTimeline from "@/app/(pages)/Home/components/shared/Highcharts/components/WeatherTimeline";
import {
  buildDaySegments,
  findRepresentativeSegment,
  getDayDisplayCode,
} from "@/utils/daySegments";
import MetricChips from "@/app/(pages)/Home/components/shared/Highcharts/components/MetricChips";
import ChartStats from "@/app/(pages)/Home/components/shared/Highcharts/components/ChartStats";
import { useNowHour } from "@/app/(pages)/Home/components/shared/Highcharts/hooks/useNowHour";
import { getCityClock, getCityUtcOffsetSeconds } from "@/utils/cityTime";
import { dayHourMoment } from "@/utils/displayTemperature";

const DayHighchartsMetrics = ({
  forecast,
  currentDay,
  city,
  isMobile = false,
  isInitialized = true,
}: DayHighchartsMetricsProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const { t, i18n } = useTranslation();

  const [HighchartsInst, setHighchartsInst] = useState<HC | null>(null);
  const [selectedDay, setSelectedDay] = useState(currentDay);
  const [chosenMetric, setChosenMetric] = useState<MetricKey>("temperature");
  const [timestamp, setTimestamp] = useState<number>(TIMESTAMP_24H);
  const cityOffset = getCityUtcOffsetSeconds(forecast);
  const nowHour = useNowHour(cityOffset);
  const [currentTime, setCurrentTime] = useState<number | string>(nowHour);

  useSubscription(CHOSEN_METRIC, (value) => {
    if (
      value !== "overview" &&
      (METRICS as readonly string[]).includes(value) &&
      value !== chosenMetric
    ) {
      setChosenMetric(value as MetricKey);
    }
  });

  const daySegments = useMemo(
    () => buildDaySegments(forecast[selectedDay]),
    [forecast, selectedDay],
  );
  const [chosenSegment, setChosenSegment] = useState<number | null>(null);
  useEffect(() => setChosenSegment(null), [selectedDay]);

  const activeSegment = useMemo(() => {
    if (chosenSegment !== null && daySegments[chosenSegment])
      return chosenSegment;
    const isToday = selectedDay === getCityClock(cityOffset).todayKey;
    if (isToday) {
      const current = daySegments.findIndex(
        (s) => nowHour >= s.from && nowHour <= s.to,
      );
      if (current !== -1) return current;
    } else {
      const representative = findRepresentativeSegment(
        daySegments,
        getDayDisplayCode(forecast[selectedDay]) ??
          forecast[selectedDay]?.weatherCode,
      );
      if (representative !== -1) return representative;
    }
    return daySegments.length ? 0 : null;
  }, [chosenSegment, daySegments, nowHour, selectedDay, forecast, cityOffset]);

  const highlightRange = useMemo(
    () =>
      activeSegment !== null && daySegments[activeSegment]
        ? {
            from: daySegments[activeSegment].from,
            to: daySegments[activeSegment].to,
          }
        : null,
    [activeSegment, daySegments],
  );

  const {
    highchartsMetrics,
    jsonldString,
    hours,
    seriesData,
    overlaySeries,
    categoryHours,
  } = useHighchartsModel({
    setHighchartsInst,
    setTimestamp,
    setSelectedDay,
    setCurrentTime,
    timestamp,
    containerRef,
    rootRef,
    isMobile,
    forecast,
    selectedDay,
    chosenMetric,
    t,
    city,
    currentTime,
    nowHour,
  });

  const chartOptions = useMemo(() => {
    return options({
      Highcharts: HighchartsInst,
      customCategories: hours,
      seriesData,
      tickInterval: highchartsMetrics[chosenMetric].tickInterval,
      chosenMetric,
      metricLabel: highchartsMetrics[chosenMetric].label,
      currentTime,
      isMobile,
      t,
      overlaySeries,
      highlightRange,
      categoryHours,
      temperatureMomentAt: (hour: number) =>
        forecast[selectedDay]
          ? dayHourMoment(forecast[selectedDay], hour)
          : undefined,
    } as HighchartsOptionsProps);
  }, [
    HighchartsInst,
    hours,
    seriesData,
    chosenMetric,
    highchartsMetrics,
    currentTime,
    isMobile,
    overlaySeries,
    highlightRange,
    forecast,
    selectedDay,
  ]);

  const daySub = useMemo(() => {
    const isToday = selectedDay === getCityClock(cityOffset).todayKey;
    const d = dayjs(selectedDay, "YYYY-MM-DD").locale(i18n.language);
    const formatted = d.format("D MMMM");
    const label = isToday ? t("week_forecast.today") : d.format("dd");
    return `${label} · ${formatted}`;
  }, [selectedDay, t, i18n.language, cityOffset]);

  return (
    <div className="relative isolate z-60" ref={rootRef}>
      {!isMobile && (
        <div className="relative z-50 mb-3 flex items-baseline gap-2.5">
          <h3 className="text-[15px] font-bold tracking-wide">
            {t("highcharts.hourly_label")}
          </h3>
          <span className="text-xs font-medium text-white/40 first-letter:uppercase">
            {daySub}
          </span>
          <div
            aria-hidden
            className="bg-violet pointer-events-none absolute -inset-6 -z-1 h-full w-64 rounded-full blur-[60px]"
          />
        </div>
      )}
      <WeatherTimeline
        segments={daySegments}
        activeIndex={activeSegment}
        onSelect={setChosenSegment}
        isMobile={isMobile}
      />

      <div
        className="items-top flex h-fit w-full justify-between"
        ref={containerRef}
      >
        <MetricChips
          metrics={highchartsMetrics}
          chosen={chosenMetric}
          accent={true}
          onSelect={(metric) => {
            setChosenMetric(metric);
            publish(CHOSEN_METRIC, metric);
          }}
        />
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonldString }}
      />

      <div className="relative z-50 h-fit w-full touch-pan-y">
        {isInitialized && HighchartsInst ? (
          <>
            <HighchartsReact
              highcharts={HighchartsInst}
              options={chartOptions}
              updateArgs={[true, true, true]}
            />
          </>
        ) : (
          <div
            aria-hidden
            style={{ height: isMobile ? 228 : 285 }}
            className="w-full"
          />
        )}

        <table
          className="sr-only"
          aria-label={`Дані графіка: ${highchartsMetrics[chosenMetric].label} за ${selectedDay}`}
        >
          <caption>
            {t("highcharts.table_detailed_data", {
              chosenMetric: highchartsMetrics[chosenMetric].label,
              selectedDay,
            })}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t("highcharts.table_hour")}</th>
              <th scope="col">{highchartsMetrics[chosenMetric].label}</th>
            </tr>
          </thead>
          <tbody>
            {hours.map((hour, index) => (
              <tr key={`${hour}-${index}`}>
                <td>{hour}</td>
                <td>
                  {forecast[selectedDay]?.[chosenMetric]?.[index] ?? "—"}{" "}
                  {getMetricUnitText(chosenMetric, t) ?? ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!isMobile && (
          <ChartStats day={forecast[selectedDay]} metric={chosenMetric} />
        )}
        <div
          className={cx(
            "absolute rounded-full blur-2xl brightness-125",
            isMobile ? "bg-violet/15 inset-0 -z-[1] h-full w-full" : "hidden",
          )}
        />
      </div>
      <div
        aria-hidden
        className="from-deep-blue/40 via-violet/40 via-vivid-blue/40 to-neon-violet/40 pointer-events-none absolute top-28 left-0 -z-1 h-4 w-8/12 rounded-full bg-gradient-to-r blur-[60px]"
      />
      <div
        aria-hidden
        className="bg-vivid-blue/20 pointer-events-none absolute top-6 -right-0 -z-1 h-52 w-52 translate-x-1/3 rounded-full blur-[60px]"
      />
      <div
        aria-hidden
        className="from-deep-blue via-violet via-vivid-blue to-neon-violet pointer-events-none absolute bottom-0 left-0 -z-1 h-4 w-full translate-y-24/12 rounded-full bg-gradient-to-r blur-[60px]"
      />
    </div>
  );
};

export default memo(DayHighchartsMetrics);
