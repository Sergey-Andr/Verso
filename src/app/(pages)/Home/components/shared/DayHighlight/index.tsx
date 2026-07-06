"use client";
import React, { memo, useMemo, useState } from "react";
import Image from "next/image";
import dayjs from "@/utils/dayjs";
import cx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { publish, useSubscription } from "@/providers/WebSocketProvider";
import { MOMENT_FORMAT } from "@/constants";
import { WeatherForecastData } from "@/types/forecast";
import {
  ACTIVE_DAY,
  CHOSEN_METRIC,
  PEAK_TIME,
} from "@/app/(pages)/Home/constants/shared";
import {
  buildMetricInsights,
  formatChartValue,
  formatMetricDeltaAbs,
  getAirDescription,
  getCloudCoverDescription,
  getHumidityDescription,
  getMetricDelta,
  getMetricLabel,
  getMetricScalePercent,
  getUvIndexDescription,
  Insight,
  METRICS_REGISTRY,
  MetricSelection,
} from "@/metrics/registry";

type Props = {
  forecast: WeatherForecastData;
  currentDay: string;
  isMobile?: boolean;
};

const toInt = (n: number | string | undefined | null) =>
  Number.isFinite(n as number) ? Math.floor(n as number) : 0;

function dayStr(date: string) {
  return dayjs(date).format("YYYY-MM-DD");
}
function isSameDay(a: string, b: string) {
  return dayStr(a) === dayStr(b);
}

const GLYPH_STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function MetricGlyph({ kind }: { kind: string }) {
  const svgProps = {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
  } as const;
  switch (kind) {
    case "wind":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M3 8h10a2.5 2.5 0 1 0-2.5-2.5M3 16h12a2.5 2.5 0 1 1-2.5 2.5M3 12h7"
          />
        </svg>
      );
    case "humidity":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11Z"
          />
        </svg>
      );
    case "cloud":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M7 17h9a4 4 0 0 0 .6-7.96A5.5 5.5 0 0 0 6 10.06 3.5 3.5 0 0 0 7 17Z"
          />
        </svg>
      );
    case "air":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M5 19c-1-6 3-12 14-13 .5 7-3 13-10 13-2 0-3-.2-4-.6Z"
          />
          <path {...GLYPH_STROKE} d="M7 18c4-4 6-6 8-9" />
        </svg>
      );
    case "uv":
      return (
        <svg {...svgProps}>
          <circle {...GLYPH_STROKE} cx="12" cy="12" r="4" />
          <path
            {...GLYPH_STROKE}
            d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18"
          />
        </svg>
      );
    case "rain":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M7 14h9a4 4 0 0 0 .6-7.96A5.5 5.5 0 0 0 6 7.06 3.5 3.5 0 0 0 7 14Z"
          />
          <path
            {...GLYPH_STROKE}
            d="M8.5 16.5 7.5 19M12.5 16.5l-1 2.5M16.5 16.5l-1 2.5"
          />
        </svg>
      );
    default:
      return null;
  }
}

const STRIP_KEYS = new Set([
  "max",
  "min",
  "avg",
  "feels",
  "range",
  "diff",
  "gusts",
]);

const gridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

function CardLabel({
  icon,
  glyph,
  accent,
  alt,
  className,
  children,
}: {
  icon?: string;
  glyph?: React.ReactNode;
  accent?: string;
  alt?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h4
      className={cx(
        "flex items-center gap-1.5 text-[11px] tracking-[0.14em] text-white/55 uppercase",
        className,
      )}
    >
      {glyph ? (
        <span
          aria-hidden
          className="shrink-0"
          style={accent ? { color: accent } : undefined}
        >
          {glyph}
        </span>
      ) : (
        icon && (
          <Image
            src={icon}
            alt={alt ?? ""}
            width={14}
            height={14}
            loading="lazy"
            className="h-3.5 w-3.5 shrink-0"
          />
        )
      )}
      <span className="truncate">{children}</span>
    </h4>
  );
}

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: "easeOut" } },
};

function MetricCard({
  children,
  className,
  onClick,
  selectLabel,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  selectLabel?: string;
}) {
  const clickable = typeof onClick === "function";
  return (
    <motion.li
      //@ts-ignore
      variants={cardVariants}
      whileTap={clickable ? { scale: 0.97 } : undefined}
      onClick={onClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? selectLabel : undefined}
      onKeyDown={
        clickable
          ? (e: React.KeyboardEvent<HTMLLIElement>) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick!();
              }
            }
          : undefined
      }
      className={cx(
        "group relative flex h-[132px] w-full flex-col p-4",
        clickable && "cursor-pointer select-none",
        className,
      )}
    >
      {children}
      {clickable && (
        <span
          aria-hidden
          className="absolute top-3 right-4 text-xl leading-none text-white/40 duration-200 group-hover:translate-x-0.5 group-hover:text-white/80"
        >
          ›
        </span>
      )}
      <div
        className={cx(
          "surface-card absolute top-0 left-0 -z-1 h-full w-full rounded-3xl",
          clickable && "duration-200 group-hover:border-white/70",
        )}
      />
    </motion.li>
  );
}

function WindCompass({ deg }: { deg: number }) {
  return (
    <svg width="46" height="46" viewBox="0 0 44 44" aria-hidden>
      <circle
        cx="22"
        cy="22"
        r="18.5"
        fill="none"
        stroke="rgba(255,255,255,0.18)"
      />
      <g
        fill="rgba(255,255,255,0.4)"
        fontSize="7"
        fontFamily="Arial"
        textAnchor="middle"
      >
        <text x="22" y="9">
          N
        </text>
        <text x="22" y="39">
          S
        </text>
        <text x="37" y="24.5">
          E
        </text>
        <text x="7" y="24.5">
          W
        </text>
      </g>
      <g transform={`rotate(${deg} 22 22)`}>
        <path d="M22 8 L25 22 L22 20 L19 22 Z" fill="#b397fd" />
        <path d="M22 36 L19 22 L22 24 L25 22 Z" fill="rgba(255,255,255,0.35)" />
      </g>
    </svg>
  );
}

function InsightCard({ insight }: { insight: Insight }) {
  if (insight.key === "direction") {
    const deg = parseInt(insight.value, 10) || 0;
    return (
      <MetricCard>
        <CardLabel className="mb-2">{insight.label}</CardLabel>
        <div className="flex h-full items-center justify-center gap-3">
          <WindCompass deg={deg} />
          <div className="text-left">
            <p className="text-xl leading-6 font-semibold">{insight.value}</p>
            {insight.caption && (
              <p className="text-[11px] leading-4 text-white/60">
                {insight.caption}
              </p>
            )}
          </div>
        </div>
      </MetricCard>
    );
  }
  return (
    <MetricCard>
      <CardLabel className="mb-2">{insight.label}</CardLabel>
      <div className="flex h-full flex-col justify-between">
        <p className="text-3xl leading-8">{insight.value}</p>
        {insight.caption && (
          <p className="text-[13px] leading-4 text-white/60">
            {insight.caption}
          </p>
        )}
      </div>
    </MetricCard>
  );
}

function HeroInsightCard({ insight }: { insight: Insight }) {
  return (
    <MetricCard className="col-span-full">
      <div className="flex h-full w-full items-center justify-between gap-3">
        <div className="min-w-0">
          <CardLabel>{insight.label}</CardLabel>
          {insight.caption && (
            <p className="mt-1.5 text-[13px] leading-4 text-white/60">
              {insight.caption}
            </p>
          )}
        </div>
        <p className="shrink-0 text-3xl leading-8">{insight.value}</p>
      </div>
    </MetricCard>
  );
}

function InsightStrip({ insights }: { insights: Insight[] }) {
  const { t } = useTranslation();
  if (!insights.length) return null;
  return (
    <div className="relative z-10 mb-4 w-full p-3">
      <ul className="grid auto-cols-fr grid-flow-col gap-1">
        {insights.map((insight) => (
          <li
            key={insight.key}
            className="min-w-0 border-l border-white/10 px-1 text-center first:border-l-0"
          >
            <p className="truncate text-[11px] tracking-[0.14em] text-white/55 uppercase">
              {t(`insights.short.${insight.key}`, {
                defaultValue: insight.label,
              })}
            </p>
            <p className="mt-1 text-xl leading-6">{insight.value}</p>
            {insight.caption && (
              <p className="mt-0.5 truncate text-[11px] text-white/50">
                {insight.caption}
              </p>
            )}
          </li>
        ))}
      </ul>
      <div className="surface-card absolute top-0 left-0 -z-1 h-full w-full rounded-3xl" />
    </div>
  );
}

const WHO_AQG: Record<string, number> = {
  pm25: 15,
  pm10: 45,
  no2: 25,
  o3: 100,
};
const POLLEN_LABEL_KEYS: Record<string, string> = {
  alder: "insights.pollen_alder",
  birch: "insights.pollen_birch",
  grass: "insights.pollen_grass",
  mugwort: "insights.pollen_mugwort",
  ragweed: "insights.pollen_ragweed",
};
const POLLEN_HIGH = 50;

function AirQualityPanel({
  day,
  hourIndex,
  t,
}: {
  day: WeatherForecastData[string];
  hourIndex: number;
  t: (key: string, options?: Record<string, unknown>) => string;
}) {
  const at = (arr?: number[]) => {
    if (!Array.isArray(arr) || !arr.length) return null;
    const v = arr[Math.min(hourIndex, arr.length - 1)];
    return Number.isFinite(v) ? Math.round(v) : null;
  };

  const items = [
    { key: "pm25", label: "PM2.5", value: at(day.pm25), aqg: WHO_AQG.pm25 },
    { key: "pm10", label: "PM10", value: at(day.pm10), aqg: WHO_AQG.pm10 },
    { key: "no2", label: "NO₂", value: at(day.no2), aqg: WHO_AQG.no2 },
    { key: "o3", label: "O₃", value: at(day.ozone), aqg: WHO_AQG.o3 },
  ];
  const withData = items.filter(
    (i): i is { key: string; label: string; value: number; aqg: number } =>
      i.value !== null,
  );
  const high = withData.filter((i) => i.value > i.aqg);

  let report: string;
  if (!withData.length) {
    report = t("air_report.no_data");
  } else if (!high.length) {
    report = t("air_report.all_ok", {
      pollutants: withData.map((i) => i.label).join(", "),
    });
  } else {
    report = t("air_report.some_high", {
      high: high.map((i) => i.label).join(", "),
      advice: t(`air_report.advice.${high[0].key}`),
    });
  }

  let pollenTop: { key: string; value: number } | null = null;
  for (const [k, arr] of Object.entries(day.pollen ?? {})) {
    const v = at(arr as number[] | undefined);
    if (v !== null && (pollenTop === null || v > pollenTop.value)) {
      pollenTop = { key: k, value: v };
    }
  }
  let pollenText: string | null = null;
  if (pollenTop && POLLEN_LABEL_KEYS[pollenTop.key]) {
    const type = t(POLLEN_LABEL_KEYS[pollenTop.key]).toLocaleLowerCase();
    pollenText =
      pollenTop.value >= POLLEN_HIGH
        ? t("air_report.pollen_high", { type })
        : t("air_report.pollen_ok", { type });
  }

  return (
    <div className="surface-card relative z-10 mb-4 rounded-3xl p-4">
      <div className="flex justify-between gap-2 border-b border-white/10 pb-3">
        {items.map((i) => (
          <div key={i.key} className="min-w-0 text-center">
            <p className="text-[11px] tracking-[0.1em] text-white/50 uppercase">
              {i.label}
            </p>
            <p
              className="mt-1 text-base font-semibold"
              style={
                i.value !== null && i.value > i.aqg
                  ? { color: "#f5a34f" }
                  : undefined
              }
            >
              {i.value !== null ? i.value : "—"}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[13px] leading-5 text-white/80">{report}</p>
      {pollenText && (
        <p className="mt-1.5 text-[13px] leading-5 text-white/65">
          {pollenText}
        </p>
      )}
    </div>
  );
}

const DayHighlight = ({ forecast, currentDay, isMobile = false }: Props) => {
  const { t, i18n } = useTranslation();
  const [activeDay, setActiveDay] = useState(currentDay);
  const [selected, setSelected] = useState<MetricSelection>("overview");

  const day = forecast[activeDay] ?? forecast[currentDay];
  const now = dayjs();
  const currentHour = now.hour();
  const isToday = day ? isSameDay(day.date, now.format(MOMENT_FORMAT)) : false;
  const hourIndex = isToday ? currentHour : PEAK_TIME;

  useSubscription(ACTIVE_DAY, (value) => setActiveDay(value));
  useSubscription(CHOSEN_METRIC, (value) => setSelected(value));

  const select = (id: MetricSelection) => {
    setSelected(id);
    publish(CHOSEN_METRIC, id);
  };

  const data = useMemo(() => {
    if (!day) return null;
    const idx = hourIndex;

    const airQuality = toInt(day.airQuality[idx]);
    const cloudsCover = toInt(day.cloudCover[idx]);
    const humidity = toInt(day.humidity[idx]);
    const uvIndex = toInt(day.uvIndex[idx]);
    const windSpeed = toInt(day.windSpeed[idx]);
    const windDirection = toInt(day.windDirection[idx]);

    const airDesc = getAirDescription(airQuality, t);
    const cloudsDesc = getCloudCoverDescription(cloudsCover, t);
    const humidityDesc = getHumidityDescription(humidity, t);
    const uvDesc = getUvIndexDescription(uvIndex, t);

    const airScaleText = t("day_highlight.sr_only.air_quality_scale", {
      value: airQuality,
      description: airDesc,
    });
    const uvScaleText = t("day_highlight.sr_only.uv_index_scale", {
      value: uvIndex,
      description: uvDesc,
    });

    const airLeftPct = getMetricScalePercent("airQuality", airQuality);
    const uvLeftPct = getMetricScalePercent("uvIndex", uvIndex);

    return {
      airQuality,
      airDesc,
      airScaleText,
      airLeftPct,
      cloudsCover,
      cloudsDesc,
      humidity,
      humidityDesc,
      uvIndex,
      uvDesc,
      uvScaleText,
      uvLeftPct,
      windSpeed,
      windDirection,
      precipitation: toInt(day.precipitation),
      precipitationSum: toInt(day.precipitationSum),
      precipitationHours: toInt(day.precipitationHours),
    };
  }, [day, hourIndex, t, i18n.language]);

  const view = useMemo(() => {
    if (!day || selected === "overview") return null;
    const def = METRICS_REGISTRY[selected];

    const insights = buildMetricInsights(selected, day, {
      t,
      hourIndex,
      isToday,
    });

    let currentValue: string | null = null;
    if (selected === "precipitation") {
      currentValue = `${toInt(day.precipitation)}%`;
    } else if (def.getHourly) {
      const values = def.getHourly(day);
      if (values.length) {
        const current = values[Math.min(hourIndex, values.length - 1)];
        currentValue = formatChartValue(selected, current, t);
      }
    }

    const anchorSource =
      def.describe && def.getHourly ? def.getHourly(day) : null;
    const anchor =
      anchorSource && anchorSource.length
        ? def.describe!(
            anchorSource[Math.min(hourIndex, anchorSource.length - 1)],
            t,
          )
        : null;

    const deltaRaw = getMetricDelta(selected, day);
    const delta =
      deltaRaw !== null
        ? {
            up: deltaRaw > 0,
            text: formatMetricDeltaAbs(selected, deltaRaw, t),
          }
        : null;

    return {
      label: getMetricLabel(selected, t),
      icon: METRICS_REGISTRY[selected].icon,
      value: currentValue,
      anchor,
      delta,
      insights,
    };
  }, [day, selected, hourIndex, isToday, t, i18n.language]);

  const insightsLayout = useMemo(() => {
    if (!view) return null;
    if (isMobile) {
      const stripCand = view.insights
        .filter((i) => STRIP_KEYS.has(i.key))
        .slice(0, 4);
      const useStrip = stripCand.length >= 2;
      const stripKeys = new Set(useStrip ? stripCand.map((i) => i.key) : []);
      const rest = view.insights.filter((i) => !stripKeys.has(i.key));
      return { hero: null, strip: useStrip ? stripCand : [], rest };
    }
    const cols = 3;
    const hero = view.insights.length % cols === 1 ? view.insights[0] : null;
    return {
      hero,
      strip: [],
      rest: hero ? view.insights.slice(1) : view.insights,
    };
  }, [view, isMobile]);

  const overviewStrip = useMemo(() => {
    if (!day || !isMobile) return [];
    const keys = ["max", "min", "avg", "feels"];
    return buildMetricInsights("temperature", day, { t, hourIndex, isToday })
      .filter((insight) => keys.includes(insight.key))
      .slice(0, 4);
  }, [day, isMobile, t, hourIndex, isToday, i18n.language]);

  if (!day) return null;

  const isOverview = selected === "overview" || !view;

  return (
    <>
      {!isMobile && (
        <h3 className="relative z-50 mb-6 flex text-3xl">
          {t("day_highlight.label")}
        </h3>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {!isOverview && (
          <motion.div
            key={`summary-${selected}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="relative z-50 mb-4 flex w-full items-center justify-between p-4"
          >
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => select("overview")}
                className="mb-1.5 flex cursor-pointer items-center text-sm text-white/60"
              >
                <span className="mr-1">‹</span>
                {t("insights.overview")}
              </button>
              <CardLabel icon={view.icon}>{view.label}</CardLabel>
              {view.anchor && (
                <p className="mt-1 text-[13px] leading-4 text-white/60">
                  {view.anchor}
                </p>
              )}
            </div>
            <div className="shrink-0 text-right">
              {view.value && <p className="text-3xl leading-8">{view.value}</p>}
              {view.delta && (
                <p className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2 py-0.5 text-[11px] text-white/85">
                  <span aria-hidden>{view.delta.up ? "↑" : "↓"}</span>
                  {view.delta.text}
                  <span className="text-white/55">
                    · {t("insights.yesterday")}
                  </span>
                </p>
              )}
            </div>
            <div className="surface-card absolute top-0 left-0 -z-1 h-full w-full rounded-3xl" />
          </motion.div>
        )}
      </AnimatePresence>

      {isMobile && isOverview && overviewStrip.length > 0 && (
        <InsightStrip insights={overviewStrip} />
      )}

      {isMobile &&
        !isOverview &&
        insightsLayout &&
        insightsLayout.strip.length > 0 && (
          <InsightStrip insights={insightsLayout.strip} />
        )}

      {isMobile && !isOverview && selected === "airQuality" && (
        <AirQualityPanel day={day} hourIndex={hourIndex} t={t} />
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.ul
          key={isOverview ? "overview" : selected}
          variants={gridVariants}
          initial="hidden"
          animate="show"
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          className={cx(
            "relative z-10 grid w-full",
            isOverview
              ? isMobile
                ? "h-fit auto-rows-[148px] grid-cols-[repeat(2,calc(50%-0.5rem))] gap-4"
                : "h-[calc(100%-3rem)] grid-cols-[208px_208px_288px] grid-rows-2 gap-6"
              : isMobile
                ? "h-fit auto-rows-[148px] grid-cols-[repeat(2,calc(50%-0.5rem))] gap-4"
                : "h-fit auto-rows-[120px] grid-cols-[208px_208px_288px] gap-6",
          )}
          style={{ contentVisibility: "auto" }}
        >
          {isOverview ? (
            <>
              <MetricCard
                onClick={() => select("windSpeed")}
                selectLabel={getMetricLabel("windSpeed", t)}
              >
                <CardLabel
                  className="mb-2"
                  glyph={<MetricGlyph kind="wind" />}
                  accent="#b397fd"
                >
                  {getMetricLabel("windSpeed", t, { short: true })}
                </CardLabel>

                <dl className="wxs:gap-2 relative mx-auto flex h-full w-full items-center justify-start gap-3">
                  <span className="relative shrink-0">
                    <svg
                      viewBox="0 0 44 44"
                      aria-hidden
                      className="wxs:w-10 h-auto w-16"
                    >
                      <circle
                        cx="22"
                        cy="22"
                        r="18.5"
                        fill="none"
                        stroke="rgba(255,255,255,0.18)"
                      />
                      <g
                        fill="rgba(255,255,255,0.4)"
                        fontSize="7"
                        fontFamily="Arial"
                        textAnchor="middle"
                      >
                        <text x="22" y="9">
                          N
                        </text>
                        <text x="22" y="39">
                          S
                        </text>
                        <text x="37" y="24.5">
                          E
                        </text>
                        <text x="7" y="24.5">
                          W
                        </text>
                      </g>
                      <g transform={`rotate(${data!.windDirection} 22 22)`}>
                        <path d="M22 8 L25 22 L22 20 L19 22 Z" fill="#b397fd" />
                        <path
                          d="M22 36 L19 22 L22 24 L25 22 Z"
                          fill="rgba(255,255,255,0.35)"
                        />
                      </g>
                    </svg>
                  </span>
                  <div className="flex flex-col">
                    <dt className="sr-only">
                      {t("day_highlight.sr_only.wind_speed")}:
                    </dt>
                    <dd className="wxs:text-xl text-2xl leading-none font-semibold whitespace-nowrap">
                      {data!.windSpeed}
                      <span className="wxs:text-xs ml-1 text-sm font-normal text-white/70">
                        {t("measures.km")}
                      </span>
                    </dd>
                    <dt className="sr-only">
                      {t("day_highlight.sr_only.wind_direction")}:
                    </dt>
                    <dd className="mt-1 text-[13px] font-normal whitespace-nowrap text-white/60">
                      {data!.windDirection}&nbsp;Н.
                    </dd>
                  </div>
                </dl>
              </MetricCard>

              <MetricCard
                onClick={() => select("humidity")}
                selectLabel={getMetricLabel("humidity", t)}
              >
                <CardLabel
                  className="mb-2"
                  glyph={<MetricGlyph kind="humidity" />}
                  accent="#40cbd8"
                >
                  {getMetricLabel("humidity", t)}
                </CardLabel>
                <dl className="flex h-full flex-col justify-between">
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.humidity_level")}:
                  </dt>
                  <dd className="text-3xl leading-8">{data!.humidity}%</dd>
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.humidity_description")}:
                  </dt>
                  <dd className="text-[13px] leading-4 text-white/60">
                    {data!.humidityDesc}
                  </dd>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-white/12">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.min(100, data!.humidity)}%`,
                        background: "linear-gradient(90deg,#3859b2,#40cbd8)",
                      }}
                    />
                  </div>
                </dl>
              </MetricCard>

              <MetricCard
                onClick={() => select("cloudCover")}
                selectLabel={getMetricLabel("cloudCover", t)}
              >
                <CardLabel
                  className="mb-2"
                  glyph={<MetricGlyph kind="cloud" />}
                  accent="#c9bef5"
                >
                  {getMetricLabel("cloudCover", t)}
                </CardLabel>
                <dl className="flex h-full flex-col justify-between">
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.clouds_level")}:
                  </dt>
                  <dd className="text-3xl leading-8">{data!.cloudsCover}%</dd>
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.clouds_description")}:
                  </dt>
                  <dd className="text-[13px] leading-4 text-white/60">
                    {data!.cloudsDesc}
                  </dd>
                </dl>
              </MetricCard>

              <MetricCard
                onClick={() => select("airQuality")}
                selectLabel={getMetricLabel("airQuality", t)}
              >
                <CardLabel
                  className="mb-2"
                  glyph={<MetricGlyph kind="air" />}
                  accent="#55d6a0"
                >
                  {getMetricLabel("airQuality", t)}
                </CardLabel>
                <dl className="flex h-full w-full flex-col justify-between">
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.air_quality_level")}:
                  </dt>
                  <dd className="mb-2 text-3xl leading-8">
                    {data!.airQuality || "…"}
                  </dd>
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.air_quality_description")}:
                  </dt>
                  <dd className="mb-2 text-[13px] leading-4 text-white/60">
                    {data!.airDesc}
                  </dd>

                  <div
                    className="bg-aqi-scale relative h-1.5 w-full rounded-full"
                    role="progressbar"
                    aria-valuenow={data!.airQuality}
                    aria-valuemin={METRICS_REGISTRY.airQuality.scale!.min}
                    aria-valuemax={METRICS_REGISTRY.airQuality.scale!.max}
                    aria-valuetext={data!.airScaleText}
                  >
                    <span
                      style={{ left: `${data!.airLeftPct}%` }}
                      className="absolute -top-1/3 left-0 z-50 h-2.5 w-2.5 rounded-full bg-white duration-300"
                    />
                  </div>
                </dl>
              </MetricCard>

              <MetricCard
                onClick={() => select("uvIndex")}
                selectLabel={getMetricLabel("uvIndex", t)}
              >
                <CardLabel
                  className="mb-2"
                  glyph={<MetricGlyph kind="uv" />}
                  accent="#f5c451"
                >
                  {getMetricLabel("uvIndex", t)}
                </CardLabel>
                <dl>
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.uv_index_level")}:
                  </dt>
                  <dd className="mb-2 text-3xl leading-8">{data!.uvIndex}</dd>
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.uv_index_description")}:
                  </dt>
                  <dd className="mb-3 text-[13px] leading-4 text-white/60">
                    {data!.uvDesc}
                  </dd>

                  <div
                    className="bg-aqi-scale relative h-1.5 w-full rounded-full"
                    role="progressbar"
                    aria-valuenow={data!.uvIndex}
                    aria-valuemin={METRICS_REGISTRY.uvIndex.scale!.min}
                    aria-valuemax={METRICS_REGISTRY.uvIndex.scale!.max}
                    aria-valuetext={data!.uvScaleText}
                  >
                    <span
                      style={{ left: `${data!.uvLeftPct}%` }}
                      className="absolute -top-1/3 z-50 h-2.5 w-2.5 rounded-full bg-white duration-300"
                    />
                  </div>
                </dl>
              </MetricCard>
            </>
          ) : selected === "airQuality" ? null : (
            <>
              {insightsLayout!.hero && (
                <HeroInsightCard
                  key={`${selected}-${insightsLayout!.hero.key}`}
                  insight={insightsLayout!.hero}
                />
              )}
              {insightsLayout!.rest.map((insight) => (
                <InsightCard
                  key={`${selected}-${insight.key}`}
                  insight={insight}
                />
              ))}
            </>
          )}
        </motion.ul>
      </AnimatePresence>

      <div
        aria-hidden
        className={cx(
          "pointer-events-none absolute rounded-full blur-[60px]",
          isMobile
            ? "top-[20%] left-0 h-52 w-52 -translate-x-1/3 bg-[#c556e0]/26"
            : "hidden",
        )}
      />
      <div
        aria-hidden
        className={cx(
          "pointer-events-none absolute rounded-full blur-[60px]",
          isMobile
            ? "top-[56%] right-0 h-52 w-52 translate-x-1/3 bg-[#3b6bd6]/30"
            : "hidden",
        )}
      />
      <div
        className={cx(
          "bg-violet/45 absolute rounded-3xl blur-2xl brightness-110",
          isMobile
            ? "bottom-0 h-40 w-40 translate-x-9/12 -translate-y-6/12"
            : "top-1/2 left-0 -z-1 h-48 w-48 translate-x-10/12 -translate-y-4/12",
        )}
      />
      <div
        className={cx(
          "bg-violet/45 absolute rounded-3xl blur-2xl brightness-110",
          isMobile
            ? "bottom-0 h-40 w-40 translate-x-9/12 -translate-y-24/12"
            : "top-1/2 right-0 -z-1 h-48 w-64 -translate-x-6/12 -translate-y-4/12",
        )}
      />
    </>
  );
};

export default memo(DayHighlight);
