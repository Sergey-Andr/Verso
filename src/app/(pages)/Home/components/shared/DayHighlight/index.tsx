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
  return dayjs(date, "YYYY-MM-DD HH:mm:ss").format("YYYY-MM-DD");
}
function isSameDay(a: string, b: string) {
  return dayStr(a) === dayStr(b);
}

const gridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

function CardLabel({
  icon,
  alt,
  className,
  children,
}: {
  icon?: string;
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
      {icon && (
        <Image
          src={icon}
          alt={alt ?? ""}
          width={14}
          height={14}
          loading="lazy"
          className="h-3.5 w-3.5 shrink-0"
        />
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
        "group relative flex h-[159px] w-full flex-col p-4",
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
          "from-violet/20 to-violet/80 bg-gradient-65 absolute top-0 left-0 -z-1 h-full w-full rounded-3xl border border-white/40 bg-gradient-to-b from-60% opacity-65 brightness-125 contrast-175",
          clickable && "duration-200 group-hover:border-white/70",
        )}
      />
    </motion.li>
  );
}

function InsightCard({ insight }: { insight: Insight }) {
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
          <li key={insight.key} className="min-w-0 px-1 text-center">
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
      <div className="from-violet/20 to-violet/80 bg-gradient-65 absolute top-0 left-0 -z-1 h-full w-full rounded-3xl border border-white/40 bg-gradient-to-b from-60% opacity-65 brightness-125 contrast-175" />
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
    if (isMobile) return { hero: null, rest: view.insights.slice(4) };
    const cols = 3;
    const hero = view.insights.length % cols === 1 ? view.insights[0] : null;
    return { hero, rest: hero ? view.insights.slice(1) : view.insights };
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
            <div className="from-violet/20 to-violet/80 bg-gradient-65 absolute top-0 left-0 -z-1 h-full w-full rounded-3xl border border-white/40 bg-gradient-to-b from-60% opacity-65 brightness-125 contrast-175" />
          </motion.div>
        )}
      </AnimatePresence>

      {isMobile &&
        (isOverview
          ? overviewStrip.length > 0 && (
              <InsightStrip insights={overviewStrip} />
            )
          : view && <InsightStrip insights={view.insights.slice(0, 4)} />)}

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
                ? "h-fit grid-cols-[repeat(2,calc(50%-0.5rem))] grid-rows-[repeat(3,164px)] gap-4"
                : "h-[calc(100%-3rem)] grid-cols-[208px_208px_288px] grid-rows-2 gap-6"
              : isMobile
                ? "h-fit auto-rows-[120px] grid-cols-[repeat(2,calc(50%-0.5rem))] gap-4"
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
                  icon={METRICS_REGISTRY.windSpeed.icon}
                  alt={`${t("day_highlight.icon_alts.wind")}: ${data!.windSpeed}`}
                >
                  {getMetricLabel("windSpeed", t, { short: true })}
                </CardLabel>

                <dl className="relative mx-auto flex h-full w-full flex-col items-center justify-center">
                  <Image
                    src="/shared/wind_direction.png"
                    alt={`${t("day_highlight.icon_alts.wind_direction")}: ${data!.windDirection}`}
                    width={106}
                    height={106}
                    loading="lazy"
                    className="absolute left-1/2 -translate-x-1/2"
                  />
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.wind_speed")}:
                  </dt>
                  <dd className="mt-2 mb-1 text-center text-2xl leading-3 font-semibold">
                    {data!.windSpeed}
                    <br />
                    <span className="text-base leading-3 font-normal">
                      {t("measures.km")}
                    </span>
                  </dd>
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.wind_direction")}:
                  </dt>
                  <dd className="text-base leading-3 font-normal text-white/60">
                    {data!.windDirection}&nbsp;Н.
                  </dd>

                  <div
                    style={{ rotate: `${data!.windDirection}deg` }}
                    className="absolute top-0 left-1/2 h-1/2 w-1 origin-bottom duration-300"
                    aria-hidden
                  >
                    <span className="absolute top-1 -left-1/2 h-1.5 w-1.5 rounded-full outline-3 outline-white" />
                  </div>
                </dl>
              </MetricCard>

              <MetricCard
                onClick={() => select("humidity")}
                selectLabel={getMetricLabel("humidity", t)}
              >
                <CardLabel
                  className="mb-2"
                  icon={METRICS_REGISTRY.humidity.icon}
                  alt={`${t("day_highlight.icon_alts.humidity")}: ${data!.humidity}%`}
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
                </dl>
              </MetricCard>

              <MetricCard
                onClick={() => select("cloudCover")}
                selectLabel={getMetricLabel("cloudCover", t)}
              >
                <CardLabel
                  className="mb-2"
                  icon={METRICS_REGISTRY.cloudCover.icon}
                  alt={`${t("day_highlight.icon_alts.clouds")}: ${data!.cloudsCover}%`}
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
                  icon={METRICS_REGISTRY.airQuality.icon}
                  alt={`${t("day_highlight.icon_alts.air_quality")}: ${data!.airQuality}, ${data!.airDesc}`}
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
                    className="bg-pink-violet relative h-1.5 w-full rounded-full"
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
                  icon={METRICS_REGISTRY.uvIndex.icon}
                  alt={`${t("day_highlight.icon_alts.uv_index")}: ${data!.uvIndex}, ${data!.uvDesc}`}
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
                    className="bg-pink-violet relative h-1.5 w-full rounded-full"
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

              <MetricCard
                onClick={() => select("precipitation")}
                selectLabel={getMetricLabel("precipitation", t)}
              >
                <CardLabel
                  className="mb-2"
                  icon={METRICS_REGISTRY.precipitation.icon}
                  alt={t("day_highlight.icon_alts.precipitation", {
                    precipitation: data!.precipitation,
                  })}
                >
                  {getMetricLabel("precipitation", t)}
                </CardLabel>
                <dl className="text-nowrap">
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.precipitation")}:
                  </dt>
                  <dd className="inline text-3xl leading-8">
                    {data!.precipitation}%&nbsp;
                  </dd>
                  <br />
                  <div className="mb-2" />
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.precipitation_sum")}:
                  </dt>
                  <dd className="inline text-[13px] text-nowrap text-white/80">
                    <Image
                      src="/shared/drop-of-liquid.png"
                      alt={t("day_highlight.icon_alts.precipitation_sum", {
                        precipitationSum: data!.precipitationSum,
                      })}
                      width={16}
                      height={16}
                      loading="lazy"
                      className="mr-2 inline"
                    />
                    <span className="wsm:hidden inline">
                      {t("metrics.precipitation_sum_short")}:
                    </span>
                    <span className="wsm:inline-block hidden">
                      {t("metrics.precipitation_sum")}:
                    </span>
                    &nbsp;
                    <span className="font-semibold text-white">
                      {data!.precipitationSum}&nbsp;{t("measures.mm")}
                    </span>
                  </dd>
                  <br />
                  <dt className="sr-only">
                    {t("day_highlight.sr_only.precipitation_hours")}:
                  </dt>
                  <dd className="flex items-center text-[13px] text-nowrap text-white/80">
                    <Image
                      src="/shared/cloud-clock.png"
                      alt={t("day_highlight.icon_alts.precipitation_hours", {
                        precipitationHours: data!.precipitationHours,
                      })}
                      width={16}
                      height={16}
                      loading="lazy"
                      className="mr-2 inline"
                    />
                    <span className="wsm:hidden inline">
                      {t("metrics.precipitation_hours_short")}:
                    </span>
                    <span className="wsm:inline-block hidden">
                      {t("metrics.precipitation_hours")}:
                    </span>
                    &nbsp;
                    <span className="shrink-0 font-semibold text-white">
                      {data!.precipitationHours}&nbsp;
                      {t("metrics.precipitation_hours_metric")}.
                    </span>
                  </dd>
                </dl>
              </MetricCard>
            </>
          ) : (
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
        className={cx(
          "bg-violet/60 absolute rounded-3xl blur-2xl brightness-125",
          isMobile
            ? "bottom-0 h-40 w-40 translate-x-9/12 -translate-y-6/12"
            : "top-1/2 left-0 -z-1 h-48 w-48 translate-x-10/12 -translate-y-4/12",
        )}
      />
      <div
        className={cx(
          "bg-violet/60 absolute rounded-3xl blur-2xl brightness-125",
          isMobile
            ? "bottom-0 h-40 w-40 translate-x-9/12 -translate-y-24/12"
            : "top-1/2 right-0 -z-1 h-48 w-64 -translate-x-6/12 -translate-y-4/12",
        )}
      />
    </>
  );
};

export default memo(DayHighlight);
