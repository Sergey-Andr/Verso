import { Dispatch, RefObject, SetStateAction, useEffect, useMemo } from "react";
import { MotionValue, useTransform } from "framer-motion";
import type { TFunction } from "i18next";
import dayjs from "@/utils/dayjs";
import { WeatherForecastData } from "@/types/forecast";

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
    // Ширина панели дедуплицируется по значению. Скрытие адресной строки на
    // Android шлёт серию resize, но меняется высота, а не ширина, поэтому
    // setContentWidth (и вызванный им ререндер панели посреди жеста) не
    // срабатывает вхолостую. Оконный resize вдобавок дебаунсится.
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
    if (windDeg >= 337.5 || windDeg < 22.5)
      return t("panel.wind_direction.north");
    if (windDeg < 67.5) return t("panel.wind_direction.north_east");
    if (windDeg < 112.5) return t("panel.wind_direction.east");
    if (windDeg < 157.5) return t("panel.wind_direction.south_east");
    if (windDeg < 202.5) return t("panel.wind_direction.south");
    if (windDeg < 247.5) return t("panel.wind_direction.south_west");
    if (windDeg < 292.5) return t("panel.wind_direction.west");
    return t("panel.wind_direction.north_west");
  }

  // Отступ меняется вместе с бинарным состоянием панели (коммит в конце
  // жеста), а не от прозрачности на каждом кадре: смена margin вызывает
  // layout контента панели.
  const marginBottom = useTransform(mainWeatherDisplay, (display: string) =>
    display === "none" ? 0 : 16,
  );

  const currentHour = dayjs().hour();
  const days = useMemo(() => Object.values(weather), [weather]);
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
