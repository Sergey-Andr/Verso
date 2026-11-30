"use client";
import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  announceTranslatedCity,
  translateCityInBackground,
} from "@/services/cityLabel";
import { TFunction } from "i18next";
import { HandleCitySearchBtn } from "@/app/(pages)/Home/types/handlers";
import { getDetailedIconName } from "@/utils/getWeatherIcon";
import { resolveIsNight } from "@/utils/dayNight";
import { nowMoment, shownTemperature } from "@/utils/displayTemperature";
import { SearchedCities } from "@/app/(pages)/Home/components/mobile/SearchCity";
import { CitiesSummary } from "@/app/(pages)/Home/types/citiesSummary";
import { rememberLatestCity } from "@/app/(components)/MyCities/utils/latestCity";
import { toLanguage } from "@/constants/i18n";
import { cityWithPlace } from "@/services/cityPlace";

type CityCardProps = {
  city: SearchedCities | CitiesSummary[number];
  t: TFunction<"translation", undefined>;
  i: number;
  handleCitySearchBtn: HandleCitySearchBtn;
};

const CityCard = ({ city, t, i, handleCitySearchBtn }: CityCardProps) => {
  const { i18n } = useTranslation();
  const isNight = resolveIsNight({
    lat: city.lat,
    lon: city.lon,
    timezone: city.timezone,
    utcOffsetSeconds: city.utcOffsetSeconds,
  });
  const icon = getDetailedIconName(city.weatherCode, isNight);
  const label = cityWithPlace(city.city, {
    region: "admin" in city ? city.admin : null,
    country: city.country ?? null,
  });

  const rememberCity = (target: typeof city) =>
    rememberLatestCity({
      cityLabel: target.city,
      country: target.country,
      lat: target.lat,
      lon: target.lon,
      geonameId: target.geonameId,
    });

  return (
    <li className="relative mb-4 flex h-52 w-full flex-col p-4">
      <div className="items-top flex h-full w-full px-4">
        <div className="mt-4 flex h-full w-full min-w-0 flex-col items-start">
          <h3 className="mb-2 text-6xl">
            {shownTemperature(
              city.temperature,
              nowMoment({
                timezone: city.timezone,
                latitude: city.lat,
                utcOffsetSeconds: city.utcOffsetSeconds,
              }),
            )}
            °
          </h3>
          <h4 className="relative mb-2 max-w-full text-xl/tight">
            <span className="line-clamp-2 text-white/60">
              {label}
            </span>

            <span
              aria-hidden="true"
              className={[
                "pointer-events-none absolute inset-0 w-full",
                "line-clamp-2 text-white",
                "[mask-image:linear-gradient(75deg,transparent_35%,white_50%,transparent_65%)]",
                "[mask-size:300%_100%]",
                "[mask-repeat:no-repeat]",
                "animate-[shine_3s_linear_infinite]",
                city.needTranslate ? "" : "opacity-0",
              ].join(" ")}
            >
              {city.city}
              {city.country ? `, ${city.country}` : ""}
              {"admin" in city && city.admin ? `, ${city.admin}` : ""}
            </span>
          </h4>
        </div>
        <div className="relative -top-4 left-4 h-fit shrink-0">
          <Image
            src={`/weather/${icon.code}.png`}
            alt={`${t(`weather.${city.weatherCode}.description`)}`}
            width={160}
            height={160}
            className="relative z-10 h-auto w-[37vw]"
          />
          {icon.sun && (
            <Image
              src={`/weather/${isNight ? "0.night" : "0"}.png`}
              alt=""
              aria-hidden
              width={100}
              height={100}
              loading="lazy"
              className="absolute -top-0 right-2 z-0 h-auto w-[25vw] translate-x-1/6 -translate-y-2/6 -rotate-15"
            />
          )}
        </div>
      </div>
      <div className="absolute bottom-8 z-50 flex w-full items-center justify-end gap-2 px-4 pr-12">
        <h5 className="shrink-0 pl-3 text-right text-xl whitespace-nowrap">
          {t(`weather.${city.weatherCode}.description`)}
        </h5>
      </div>
      <Image
        src={i === 0 ? `/shared/card-bg-to-b.svg` : "/shared/card-bg-to-l.svg"}
        alt="card"
        width={390}
        height={185}
        className="absolute inset-0 -z-1 h-fit w-full"
      />
      <Link
        onClick={() => {
          rememberCity(city);
          translateCityInBackground(city, i18n.language, (translated) => {
            rememberCity(translated);
            announceTranslatedCity(translated, toLanguage(i18n.language));
          });
          handleCitySearchBtn(false);
        }}
        href={`/${encodeURIComponent("погода")}/${city.city}/${city.lat}/${city.lon}`}
        className="absolute inset-0 z-50 h-full w-full"
      />
    </li>
  );
};

export default CityCard;
