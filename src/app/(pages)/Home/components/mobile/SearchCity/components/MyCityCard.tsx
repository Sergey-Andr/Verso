"use client";
import React from "react";
import { shownCityTemperature } from "@/app/(components)/MyCities/utils/cityWeather";
import Image from "next/image";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { toLanguage } from "@/constants/i18n";
import { cityPagePath } from "@/constants";
import { getDetailedIconName } from "@/utils/getWeatherIcon";
import CategoryIcon, {
  HomeIcon,
} from "@/app/(components)/MyCities/CategoryIcon";
import RowMenu from "@/app/(components)/MyCities/RowMenu";
import {
  CityWeather,
  StoredCity,
} from "@/app/(components)/MyCities/types";
import { canBeHome } from "@/app/(components)/MyCities/utils/roles";

type MyCityCardProps = {
  city: StoredCity;
  weather?: CityWeather;
  index: number;
  onOpen: () => void;
  onEditRole: () => void;
  onCompare: () => void;
  onCompareWith: () => void;
  onDelete: () => void;
};

const MyCityCard = ({
  city,
  weather,
  index,
  onOpen,
  onEditRole,
  onCompare,
  onCompareWith,
  onDelete,
}: MyCityCardProps) => {
  const { t, i18n } = useTranslation();
  const ready = weather?.status === "ready" ? weather : null;
  const isNight = ready?.isNight ?? false;
  const icon = ready ? getDetailedIconName(ready.weatherCode, isNight) : null;

  const roleText = city.role
    ? city.role.caption || t(`sidebar.role.category.${city.role.category}`)
    : null;

  return (
    <li className="relative mb-4 flex h-52 w-full flex-col p-4">
      <div className="items-top flex h-full w-full px-4">
        <div className="mt-4 flex h-full w-full min-w-0 flex-col items-start">
          <h3 className="mb-2 text-6xl">
            {ready ? `${shownCityTemperature(ready)}°` : ""}
          </h3>
          <h4 className="mb-2 flex max-w-full items-center gap-1.5 text-xl text-white/60">
            <span className="truncate">
              {city.cityLabel}
              {city.country ? `, ${city.country}` : ""}
            </span>
            {city.isHome && (
              <HomeIcon className="text-soft-purple h-4 w-4 shrink-0" />
            )}
          </h4>
        </div>
        {icon && (
          <div className="relative -top-4 left-4 h-fit shrink-0">
            <Image
              src={`/weather/${icon.code}.png`}
              alt=""
              aria-hidden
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
        )}
      </div>

      <div className="absolute bottom-8 z-60 flex w-full items-center justify-between gap-2 px-4 pr-12">
        <button
          type="button"
          onClick={onEditRole}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left text-xl"
        >
          {city.role ? (
            <>
              <CategoryIcon
                category={city.role.category}
                className="h-4 w-4 shrink-0 text-white/60"
              />
              <span className="truncate text-white/60">{roleText}</span>
            </>
          ) : (
            <span className="text-soft-purple truncate">
              + {t("sidebar.role.add")}
            </span>
          )}
        </button>

        {ready && (
          <h5 className="shrink-0 pl-3 text-right text-xl">
            {t(`weather.${ready.weatherCode}.description`)}
          </h5>
        )}
      </div>

      <Image
        src={
          index === 0 ? `/shared/card-bg-to-b.svg` : "/shared/card-bg-to-l.svg"
        }
        alt=""
        aria-hidden
        width={390}
        height={185}
        className="absolute inset-0 -z-1 h-fit w-full"
      />

      <Link
        onClick={onOpen}
        href={cityPagePath(
          {
            name: city.cityLabel,
            geonameId: city.geonameId,
            lat: city.lat,
            lon: city.lon,
          },
          toLanguage(i18n.language),
        )}
        aria-label={city.cityLabel}
        className="absolute inset-0 z-50 h-full w-full"
      />

      <RowMenu
        canBeCompared={canBeHome(city) && !city.isHome}
        onEditRole={onEditRole}
        onCompare={onCompare}
        onCompareWith={onCompareWith}
        onDelete={onDelete}
        variant="mobile"
        triggerClassName="absolute top-5 right-5 z-60 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-[#48319D]/45 text-white/80 backdrop-blur-xs [transition:var(--tr)] hover:text-white"
      />
    </li>
  );
};

export default MyCityCard;
