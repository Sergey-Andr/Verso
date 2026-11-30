"use client";
import React, { useRef } from "react";
import Image from "next/image";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import CategoryIcon from "@/app/(components)/MyCities/CategoryIcon";
import { StoredCity } from "@/app/(components)/MyCities/types";
import { skyGradient } from "@/app/(components)/Compare/sky";
import { clampCity } from "@/app/(components)/Compare/utils/compareText";
import {
  PanelSpan,
  resolveBackdrop,
} from "@/app/(components)/Compare/backdrop";
import PanelBackdrop from "@/app/(components)/Compare/PanelBackdrop";
import {
  getDetailedIconName,
  getWeatherIconName,
  weatherIconCorrection,
} from "@/utils/getWeatherIcon";
import { getPrecipitation } from "@/app/(pages)/Home/components/mobile/MainWeatherDisplay/features/getPrecipitation";
import WeatherPrecipitation from "@/app/(pages)/Home/components/mobile/MainWeatherDisplay/components/WeatherPrecipitation";
import { shownSideTemperature } from "@/app/(components)/Compare/utils/compareModel";

export type PanelWeather = {
  temperature: number;
  weatherCode: number;
  windSpeed: number;
  isNight: boolean;
  countryCode?: string | null;
  utcOffset?: number | null;
};

type ComparePanelProps = {
  city: StoredCity;
  caption: string;
  weather: PanelWeather | null;
  failed: boolean;
  mirrored: boolean;
  compact: boolean;
  span: PanelSpan | null;
};

const ComparePanel = ({
  city,
  caption,
  weather,
  failed,
  mirrored,
  compact,
  span,
}: ComparePanelProps) => {
  const { t } = useTranslation();
  const iconRef = useRef<HTMLImageElement | null>(null);

  const icon = weather
    ? getDetailedIconName(weather.weatherCode, weather.isNight)
    : null;
  const iconName = weather
    ? getWeatherIconName(weather.weatherCode, weather.isNight)
    : null;
  const precip = weather
    ? getPrecipitation(weatherIconCorrection(weather.weatherCode).code)
    : {};
  const backdrop = weather
    ? resolveBackdrop(weather.weatherCode, weather.isNight)
    : null;

  return (
    <div
      className={cx(
        "relative isolate overflow-hidden rounded-2xl border border-white/12",
        compact ? "h-60" : "h-80",
      )}
      style={{
        backgroundImage: weather
          ? skyGradient(weather.weatherCode, weather.isNight)
          : "linear-gradient(180deg, #171334 0%, #221a4d 100%)",
      }}
    >
      {backdrop && (
        <PanelBackdrop layers={backdrop} mirrored={mirrored} span={span} />
      )}

      <Image
        src="/shared/house.mobile.webp"
        alt=""
        aria-hidden
        width={780}
        height={780}
        priority={false}
        className={cx(
          "pointer-events-none absolute -bottom-6 z-10 h-auto",
          compact ? "w-56" : "w-72",
          mirrored ? "left-0 -scale-x-100" : "right-0",
        )}
        style={{ filter: "drop-shadow(0 24px 38px rgba(5,3,20,.55))" }}
      />

      <div
        aria-hidden
        className="absolute inset-y-0 z-20 w-[72%]"
        style={{
          left: mirrored ? undefined : 0,
          right: mirrored ? 0 : undefined,
          backgroundImage: `linear-gradient(${mirrored ? 270 : 90}deg, rgba(6,4,20,0.68) 0%, rgba(6,4,20,0.42) 58%, rgba(6,4,20,0) 100%)`,
        }}
      />

      {iconName && icon && weather && (
        <span
          aria-hidden
          className={cx(
            "absolute z-30 block -translate-x-1/2",
            compact ? "top-[4%] h-16 w-16" : "top-[5%] h-24 w-24",
          )}
          style={{ left: mirrored ? "56%" : "86%" }}
        >
          <Image
            ref={iconRef}
            src={`/weather/${iconName}.png`}
            alt=""
            aria-hidden
            width={220}
            height={220}
            className={cx(
              "v-floaty absolute top-0 right-0 z-30 h-auto",
              weather.weatherCode === 0
                ? weather.isNight
                  ? "w-[76.9%]"
                  : "icon-sun w-[76.9%]"
                : "w-full",
            )}
            style={{ filter: "drop-shadow(0 18px 34px rgba(5,3,20,.5))" }}
          />
          <Image
            src={`/weather/${weather.isNight ? "0.night" : "0"}.png`}
            alt=""
            aria-hidden
            width={120}
            height={120}
            loading="lazy"
            className={cx(
              "v-floaty-slow absolute -top-[15.4%] right-0 z-20 h-auto w-[53.8%] -rotate-5",
              !icon.sun && "hidden",
            )}
          />
          {weather.weatherCode === 3 && (
            <Image
              src={`/weather/${iconName}.png`}
              alt=""
              aria-hidden
              width={150}
              height={130}
              loading="lazy"
              className="v-floaty-slow absolute top-0 right-0 z-10 h-auto w-[61.5%] -translate-x-[133.3%] translate-y-full opacity-85 blur-[1.5px] brightness-90"
            />
          )}
        </span>
      )}

      {icon && (
        <WeatherPrecipitation
          precip={precip}
          emitterRef={iconRef}
          cone_spread={0.2}
          cone_lean={0.25}
          cone_exp={1}
          fullscreenFlash={false}
          fogHeightFactor={2}
          className="!-inset-6 z-20 !h-[calc(100%+3rem)] !w-[calc(100%+3rem)]"
        />
      )}

      <div
        className={cx(
          "relative z-30 flex h-full w-[46%] flex-col justify-end p-4 sm:p-5",
          mirrored ? "ml-auto items-end text-right" : "items-start",
        )}
      >
        <div
          className={cx(
            "flex max-w-full items-center gap-1.5",
            mirrored && "flex-row-reverse",
          )}
        >
          <span className="truncate rounded-full border border-white/20 bg-black/25 px-2.5 py-1 text-[13px] font-semibold">
            {clampCity(city.cityLabel)}
          </span>
          {caption && (
            <span className="flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-1 text-[12px] text-white/80">
              {city.role && (
                <CategoryIcon
                  category={city.role.category}
                  className="h-3 w-3 shrink-0"
                />
              )}
              <span className="max-w-20 truncate">{caption}</span>
            </span>
          )}
        </div>

        {weather ? (
          <>
            <p
              className={cx(
                "mt-3 leading-none font-bold",
                compact ? "text-5xl" : "text-6xl",
              )}
            >
              {shownSideTemperature({
                temperature: weather.temperature,
                latitude: Number(city.lat),
                countryCode: weather.countryCode,
                utcOffset: weather.utcOffset,
              })}
              °
            </p>
            <p className="mt-2 text-sm font-medium text-white/75">
              {t(`weather.${weather.weatherCode}.description`)}
            </p>
          </>
        ) : (
          <p className="mt-4 text-sm text-white/55">
            {failed ? t("compare.failed") : t("a11y.loading")}
          </p>
        )}
      </div>
    </div>
  );
};

export default ComparePanel;
