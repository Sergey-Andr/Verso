"use client";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import { toLanguage } from "@/constants/i18n";
import { fetchCitiesSummary } from "@/app/(pages)/Home/services/fetchCitiesSummary";
import { CitiesSummary } from "@/app/(pages)/Home/types/citiesSummary";
import { getDetailedIconName } from "@/utils/getWeatherIcon";
import { resolveIsNight } from "@/utils/dayNight";
import { dateKeyAt, shownTemperature } from "@/utils/displayTemperature";
import { publish } from "@/providers/WebSocketProvider";
import { cityPagePath } from "@/constants";
import { rememberLatestCity } from "@/app/(components)/MyCities/utils/latestCity";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";
import {
  ASYNC_PANEL,
  ASYNC_PANEL_FETCHED,
  ASYNC_PANEL_PENDING,
} from "@/constants";

const VISIBLE_LIMIT = 4;

const SidebarUaCities = () => {
  const { t, i18n } = useTranslation();
  const [cities, setCities] = useState<CitiesSummary>([]);
  const [expanded, setExpanded] = useState(false);
  const hostRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    (async () => {
      const res = await fetchCitiesSummary(i18n.language);
      if (Array.isArray(res)) setCities(res);
      hostRef.current?.setAttribute("data-state", ASYNC_PANEL_FETCHED);
    })();
  }, [i18n.language]);

  const visible = expanded ? cities : cities.slice(0, VISIBLE_LIMIT);
  const hiddenCount = Math.max(cities.length - VISIBLE_LIMIT, 0);

  return (
    <nav aria-label={t("footer.label")}>
      <h4 className="mb-2 px-2 text-xs tracking-[0.12em] text-white/45 uppercase">
        {t("footer.label")}
      </h4>

      <ul
        id={ASYNC_PANEL}
        ref={hostRef}
        data-state={ASYNC_PANEL_PENDING}
        className="flex flex-col gap-1"
      >
        {visible.map((city) => {
          const isNight = resolveIsNight({
            lat: city.lat,
            lon: city.lon,
            timezone: city.timezone,
            utcOffsetSeconds: city.utcOffsetSeconds,
          });
          const icon = getDetailedIconName(city.weatherCode, isNight);
          return (
            <li key={`${city.city}-${city.lat}-${city.lon}`}>
              <Link
                href={cityPagePath(
                  {
                    name: city.city,
                    geonameId: city.geonameId,
                    lat: city.lat,
                    lon: city.lon,
                  },
                  toLanguage(i18n.language),
                )}
                onClick={() => {
                  rememberLatestCity({
                    cityLabel: city.city,
                    country: city.country,
                    lat: city.lat,
                    lon: city.lon,
                    geonameId: city.geonameId,
                  });
                  publish(CITY_LABEL, city.city);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-2xl px-2.5 py-2 duration-200 hover:bg-white/5"
              >
                <span className="relative h-7 w-7 shrink-0">
                  <Image
                    src={`/weather/${icon.code}.png`}
                    alt={t(`weather.${city.weatherCode}.description`)}
                    width={28}
                    height={28}
                    className="relative z-10 h-7 w-7 object-contain"
                  />
                  {icon.sun && (
                    <Image
                      src={`/weather/${isNight ? "0.night" : "0"}.png`}
                      alt=""
                      aria-hidden
                      width={14}
                      height={14}
                      loading="lazy"
                      className="absolute -top-1 -right-0.5 z-0 h-auto w-3.5 -rotate-15"
                    />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm leading-4">
                    {city.city}
                  </span>
                  <span className="block truncate text-[11px] leading-3.5 text-white/50">
                    {t(`weather.${city.weatherCode}.description`)}
                  </span>
                </span>
                <span className="text-base leading-none font-semibold whitespace-nowrap">
                  {shownTemperature(
                    city.tempMax,
                    dateKeyAt(new Date(), city.utcOffsetSeconds),
                  )}
                  °
                </span>
              </Link>
            </li>
          );
        })}

        {cities.length > VISIBLE_LIMIT && (
          <li>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className={cx(
                "w-full cursor-pointer rounded-2xl border border-dashed border-white/25 px-2.5 py-2 text-[13px] text-white/55 duration-200",
                "hover:border-white/50 hover:text-white",
              )}
            >
              {expanded
                ? t("sidebar.collapse")
                : t("sidebar.show_more", { count: hiddenCount })}
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
};

export default SidebarUaCities;
