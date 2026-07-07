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
import WeatherTimeline, {
  buildDaySegments,
  PRECIP_GLYPHS,
} from "@/app/(pages)/Home/components/shared/Highcharts/components/WeatherTimeline";
import MetricChips from "@/app/(pages)/Home/components/shared/Highcharts/components/MetricChips";

const DayHighchartsMetrics = ({
  forecast,
  currentDay,
  city,
  isMobile = false,
  isInitialized = true,
}: DayHighchartsMetricsProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  const [HighchartsInst, setHighchartsInst] = useState<HC | null>(null);
  const [selectedDay, setSelectedDay] = useState(currentDay);
  const [chosenMetric, setChosenMetric] = useState<MetricKey>("temperature");
  const [timestamp, setTimestamp] = useState<number>(TIMESTAMP_24H);
  const [currentTime, setCurrentTime] = useState<number | string>(
    dayjs().hour(),
  );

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
    const precip = daySegments.findIndex((s) =>
      PRECIP_GLYPHS.includes(s.glyph),
    );
    if (precip !== -1) return precip;
    if (selectedDay === currentDay) {
      const nowHour = dayjs().hour();
      const current = daySegments.findIndex(
        (s) => nowHour >= s.from && nowHour <= s.to,
      );
      if (current !== -1) return current;
    }
    return daySegments.length ? 0 : null;
  }, [chosenSegment, daySegments, selectedDay, currentDay]);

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

  const { highchartsMetrics, jsonldString, hours, seriesData, overlaySeries } =
    useHighchartsModel({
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
  ]);

  return (
    <div className="relative isolate z-60" ref={rootRef}>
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
          <HighchartsReact
            highcharts={HighchartsInst}
            options={chartOptions}
            updateArgs={[true, true, true]}
          />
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

        <div
          className={cx(
            "bg-violet/40 absolute top-5/12 left-16 -z-[1] h-48 w-64 -translate-y-1/2 rounded-full blur-2xl brightness-125",
            isMobile && "hidden",
          )}
        />
        <div
          className={cx(
            "bg-violet/40 absolute top-5/12 left-[51.5%] -z-[1] h-48 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl brightness-125",
            isMobile && "hidden",
          )}
        />
        <div
          className={cx(
            "absolute rounded-full blur-2xl brightness-125",
            isMobile
              ? "bg-violet/15 inset-0 -z-[1] h-full w-full"
              : "bg-violet/40 top-5/12 right-8 -z-[1] h-48 w-64 -translate-y-1/2",
          )}
        />
      </div>
    </div>
  );
};

export default memo(DayHighchartsMetrics);
