import { Dispatch, RefObject, SetStateAction, useEffect, useMemo } from "react";
import { MotionValue, useTransform } from "framer-motion";
import type { TFunction } from "i18next";
import { WeatherForecastData } from "@/types/forecast";
import { getCityClockFromWeather } from "@/utils/cityTime";
import { windDirectionShortKey } from "@/utils/windDirection";

type useBuildForecastPanelModelParams = {
  setContentWidth: Dispatch<SetStateAction<number | null>>;
  panelRef: RefObject<HTMLElement>;
  t: TFunction;
  mainWeatherDisplay: MotionValue<string>;
  weather: WeatherForecastData;
  contentWidth: number;
};

export const useBuildForecastPanelModel = ({
  setContentWidth,
  panelRef,
  t,
  mainWeatherDisplay,
  weather,
  contentWidth,
}: useBuildForecastPanelModelParams) => {
  useEffect(() => {
    let last = -1;
    let timer: number | null = null;

    const commit = (w: number) => {
      const rounded = Math.round(w);
      if (rounded === last) return;
      last = rounded;
      setContentWidth(rounded);
    };

    const measure = () => {
      const el = panelRef.current;
      commit(el ? el.getBoundingClientRect().width : window.innerWidth);
    };

    measure();

    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (typeof w === "number") commit(w);
    });
    if (panelRef.current) ro.observe(panelRef.current);

    const onResize = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(measure, 150);
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [panelRef, setContentWidth]);

  function precipitationDescription(precipitationSum: number): string {
    if (precipitationSum === 0) return t("panel.precipitation.none");
    if (precipitationSum <= 0.5) return t("panel.precipitation.drizzle");
    if (precipitationSum <= 2) return t("panel.precipitation.light");
    if (precipitationSum <= 6) return t("panel.precipitation.moderate");
    return t("panel.precipitation.downpour");
  }

  function windSpeedDescription(windSpeed: number): string {
    if (windSpeed <= 1) return t("panel.wind_speed.calm");
    if (windSpeed <= 5) return t("panel.wind_speed.light");
    if (windSpeed <= 10) return t("panel.wind_speed.moderate");
    if (windSpeed <= 17) return t("panel.wind_speed.strong");
    return t("panel.wind_speed.storm");
  }

  function windDirection(windDeg: number): string {
    return t(windDirectionShortKey(windDeg));
  }

  const marginBottom = useTransform(mainWeatherDisplay, (display: string) =>
    display === "none" ? 0 : 16,
  );

  const { hour: currentHour, todayKey } = getCityClockFromWeather(weather);
  const days = useMemo(
    () => Object.values(weather).filter((d) => d.date >= todayKey),
    [weather, todayKey],
  );
  const useSwiper = contentWidth !== null && contentWidth < 504;

  return {
    precipitationDescription,
    windSpeedDescription,
    windDirection,
    marginBottom,
    currentHour,
    days,
    useSwiper,
  };
};
