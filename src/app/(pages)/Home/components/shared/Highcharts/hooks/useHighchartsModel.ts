import { useEffect, useMemo, useState } from "react";
import { getStoredData } from "@/utils/store";
import { ACTIVE_DAY, TIMESTAMP } from "@/app/(pages)/Home/constants/shared";
import { useSubscription } from "@/providers/WebSocketProvider";
import {
  TIME_STEP,
  TIMESTAMP_12H,
  TIMESTAMP_24H,
} from "@/app/(pages)/Home/components/shared/Highcharts/constants";
import {
  MetricKey,
  Point,
} from "@/app/(pages)/Home/components/shared/Highcharts/types";
import { getSeriesSafe } from "@/app/(pages)/Home/components/shared/Highcharts/utils/getSeriesSafe";
import {
  buildChartMetricOptions,
  getMetricUnitText,
  METRICS_REGISTRY,
} from "@/metrics/registry";
import dayjs from "@/utils/dayjs";
import { pickNearestIndex } from "@/app/(pages)/Home/components/shared/Highcharts/utils/pickNearestIndex";
import { toH24 } from "@/app/(pages)/Home/components/shared/Highcharts/utils/toH24";

export const useHighchartsModel = ({
  setHighchartsInst,
  setTimestamp,
  setSelectedDay,
  setCurrentTime,
  timestamp,
  containerRef,
  rootRef,
  setIsOpen,
  isMobile,
  forecast,
  selectedDay,
  chosenMetric,
  t,
  city,
  currentTime,
}) => {
  const [canLoadChart, setCanLoadChart] = useState(false);

  useEffect(() => {
    const el = rootRef?.current ?? containerRef.current;
    if (typeof IntersectionObserver === "undefined" || !el) {
      setCanLoadChart(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCanLoadChart(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px 0px", threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!canLoadChart) return;
    let mounted = true;

    (async () => {
      try {
        const hcMod = await import("highcharts");
        const Highcharts = (hcMod as any).default ?? hcMod;

        if (!isMobile) {
          const accMod = await import("highcharts/modules/accessibility");
          const initAccessibility = (accMod as any).default ?? accMod;

          if (typeof initAccessibility === "function") {
            initAccessibility(Highcharts);
          } else {
            console.warn(
              "[Highcharts] accessibility module did not export a function; assuming side-effect registration.",
            );
          }
        }

        if (mounted) setHighchartsInst(Highcharts);
      } catch (e) {
        console.error("[Highcharts] init failed:", e);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [canLoadChart, isMobile]);

  useEffect(() => {
    const time = getStoredData(TIMESTAMP) ?? TIMESTAMP_24H;
    setTimestamp(time);
  }, []);

  useSubscription(ACTIVE_DAY, (value) => setSelectedDay(value));
  useSubscription(TIMESTAMP, (value) => setTimestamp(value));

  useEffect(() => {
    setCurrentTime(
      +timestamp === TIMESTAMP_24H
        ? dayjs().hour()
        : dayjs().locale("en").format("h A"),
    );
  }, [timestamp]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const target = e.target as Node;
      if (!containerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("click", onDocClick, true);
    return () => document.removeEventListener("click", onDocClick, true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const hours = useMemo(() => {
    const formatter =
      +timestamp === TIMESTAMP_24H ? "HH:mm" : ("hh:mm A" as const);
    return Array.from(
      { length: isMobile ? TIMESTAMP_12H : TIMESTAMP_24H },
      (_, i) => {
        const hour = isMobile ? i * TIME_STEP + 1 : i;
        return dayjs()
          .hour(hour)
          .minute(0)
          .second(0)
          .millisecond(0)
          .locale("en")
          .format(formatter);
      },
    );
  }, [isMobile, timestamp]);

  const highlightIndex = useMemo(() => {
    const nowH24 =
      typeof currentTime === "number" ? currentTime : toH24(currentTime);
    return pickNearestIndex(hours, nowH24);
  }, [hours, currentTime]);

  const seriesValues: number[] = useMemo(() => {
    const raw = forecast[selectedDay]?.[chosenMetric] ?? [];
    const arr = Array.isArray(raw)
      ? raw.map((v: any) => +v).filter(Number.isFinite)
      : [];
    return isMobile ? arr.filter((_, i) => i % 2 === 1) : arr;
  }, [forecast, selectedDay, chosenMetric, isMobile]);

  const seriesData: Point[] = useMemo(() => {
    return seriesValues.map((y, i) =>
      i === highlightIndex
        ? { y, borderWidth: 1, borderColor: "rgba(255,255,255,.95)" }
        : y,
    );
  }, [seriesValues, highlightIndex]);

  const overlaySeries = useMemo(() => {
    const overlay = METRICS_REGISTRY[chosenMetric]?.chart?.overlay;
    if (!overlay) return null;
    const values = getSeriesSafe(forecast[selectedDay], overlay.field as any);
    const data = isMobile ? values.filter((_, i) => i % 2 === 1) : values;
    if (!data.length) return null;
    const minDelta = overlay.minDelta ?? 0;
    if (minDelta > 0) {
      const diverges = data.some(
        (v, i) => Math.abs(v - (seriesValues[i] ?? v)) >= minDelta,
      );
      if (!diverges) return null;
    }
    return { name: t(overlay.labelKey), data };
  }, [chosenMetric, forecast, selectedDay, isMobile, seriesValues, t]);

  const highchartsMetrics: Record<
    MetricKey,
    { label: string; value: MetricKey; tickInterval: number }
  > = useMemo(() => buildChartMetricOptions(t), [t]);

  const charts = useMemo<number[]>(() => {
    const values = getSeriesSafe(forecast[selectedDay], chosenMetric);
    return isMobile ? values.filter((_, i) => i % 2 === 1) : values.slice();
  }, [isMobile, chosenMetric, forecast, selectedDay]);

  // JSON-LD описывает температурный ряд дня и не зависит от выбранной метрики.
  // Пересобирается один раз при смене дня (а не на каждый рендер и не при
  // переключении метрики). datePublished детерминирован по дате дня. Готовая
  // строка кэшируется здесь, чтобы JSON.stringify не выполнялся в разметке на
  // каждый рендер.
  const jsonldString = useMemo(() => {
    const day = forecast[selectedDay];
    if (!day) return "";

    const label = highchartsMetrics.temperature.label;
    const unit = getMetricUnitText("temperature", t);
    const start = dayjs(day.date).startOf("day").toISOString();
    const end = dayjs(day.date)
      .hour(23)
      .minute(0)
      .second(0)
      .millisecond(0)
      .toISOString();
    const temperatureSeries = getSeriesSafe(day, "temperature");

    return JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: t("highcharts.jsonld.name", {
        chosenMetric: label,
        city,
        selectedDay: dayjs(selectedDay).format("DD MMMM YYYY"),
      }),
      description: t("highcharts.jsonld.description", {
        chosenMetric: label,
        metricUnit: unit,
        city,
        selectedDay: dayjs(selectedDay).format("DD MMMM YYYY"),
      }),
      creator: { "@type": "Organization", name: "Verso" },
      datePublished: start,
      temporalCoverage: `${start}/${end}`,
      variableMeasured: label,
      measurementTechnique: t("highcharts.jsonld.measurementTechnique"),
      dataset: {
        about: temperatureSeries.map((value: number, index: number) => {
          const observationMoment = dayjs(day.date)
            .hour(index)
            .minute(0)
            .second(0)
            .millisecond(0);
          return {
            "@type": "Observation",
            name: `${label} в ${observationMoment.format("HH:mm")}`,
            value,
            unitText: unit,
            observationDate: observationMoment.toISOString(),
          };
        }),
      },
    });
  }, [city, selectedDay, forecast, highchartsMetrics, t]);

  return { highchartsMetrics, jsonldString, hours, seriesData, overlaySeries };
};
