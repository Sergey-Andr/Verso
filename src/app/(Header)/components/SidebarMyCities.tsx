"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import cx from "clsx";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { toLanguage } from "@/constants/i18n";
import { FIRST_CITY, LATEST_CITY, MY_CITIES, cityPagePath } from "@/constants";
import {
  getCookie,
  getStoredData,
  safeJsonParse,
  setCookie,
  setStoredData,
} from "@/utils/store";
import { fetchDetailedSummary } from "@/services/forecast";
import { getDetailedIconName } from "@/utils/getWeatherIcon";
import { resolveIsNight } from "@/utils/dayNight";
import { publish, useSubscription } from "@/providers/WebSocketProvider";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";

type StoredCity = {
  cityLabel: string;
  country?: string;
  lat: number;
  lon: number;
};

type CityWeather = {
  weatherCode?: number;
  isNight?: boolean;
  temperature?: number;
};

const SAME_POINT_KM = 1.5;
const SAME_NAME_KM = 30;
const KM_PER_DEGREE = 111;

const distanceKm = (a: StoredCity, b: StoredCity) => {
  const midLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dLat = (a.lat - b.lat) * KM_PER_DEGREE;
  const dLon = (a.lon - b.lon) * KM_PER_DEGREE * Math.cos(midLat);
  return Math.hypot(dLat, dLon);
};

const normalizeLabel = (value?: string) =>
  (value ?? "").trim().toLocaleLowerCase();

const sameCountry = (a: StoredCity, b: StoredCity) =>
  !a.country || !b.country || a.country === b.country;

const sameCity = (a: StoredCity, b: StoredCity) => {
  if (!sameCountry(a, b)) return false;

  const km = distanceKm(a, b);
  if (km <= SAME_POINT_KM) return true;
  if (km > SAME_NAME_KM) return false;

  const labelA = normalizeLabel(a.cityLabel);
  const labelB = normalizeLabel(b.cityLabel);
  return Boolean(labelA) && labelA === labelB;
};

const readLatest = (): StoredCity | null => {
  const parsed =
    safeJsonParse<any>(getCookie(LATEST_CITY)) ??
    safeJsonParse<any>(getCookie(FIRST_CITY));
  if (!parsed?.lat || !parsed?.lon) return null;
  return {
    cityLabel: parsed.cityLabel || parsed.cityEn || "",
    country: parsed.country,
    lat: +parsed.lat,
    lon: +parsed.lon,
  };
};

const SidebarMyCities = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { t, i18n } = useTranslation();
  const [cities, setCities] = useState<StoredCity[]>([]);
  const [weather, setWeather] = useState<Record<string, CityWeather>>({});
  const [current, setCurrent] = useState<StoredCity | null>(null);

  useEffect(() => {
    const stored = getStoredData(MY_CITIES);
    if (Array.isArray(stored)) setCities(stored);
  }, []);

  useEffect(() => {
    setCurrent(readLatest());
  }, [pathname]);

  useSubscription(CITY_LABEL, () => setCurrent(readLatest()));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const c of cities) {
        const key = `${c.lat},${c.lon}`;
        if (weather[key]) continue;
        try {
          const summary = await fetchDetailedSummary({
            lat: c.lat,
            lon: c.lon,
            city: c.cityLabel,
          });
          if (cancelled) return;
          setWeather((prev) => ({
            ...prev,
            [key]: {
              weatherCode: summary.weatherCode,
              temperature: summary.temperature,
              isNight: resolveIsNight({
                lat: c.lat,
                lon: c.lon,
                timezone: summary.timezone,
                utcOffsetSeconds: summary.utcOffsetSeconds,
              }),
            },
          }));
        } catch {}
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cities]);

  const persist = useCallback((next: StoredCity[]) => {
    setCities(next);
    setStoredData(MY_CITIES, next);
  }, []);

  const addCurrent = useCallback(() => {
    const latest = readLatest();
    if (!latest?.cityLabel) return;
    if (cities.some((c) => sameCity(c, latest))) return;
    persist([...cities, latest]);
  }, [cities, persist]);

  const removeCity = useCallback(
    (city: StoredCity) => {
      persist(cities.filter((c) => !sameCity(c, city)));
    },
    [cities, persist],
  );

  const openCity = useCallback(
    (city: StoredCity) => {
      setCookie(
        LATEST_CITY,
        JSON.stringify({
          cityLabel: city.cityLabel,
          country: city.country,
          lat: city.lat,
          lon: city.lon,
        }),
      );
      publish(CITY_LABEL, city.cityLabel);
      router.push(
        cityPagePath(city.cityLabel, city.lat, city.lon, toLanguage(i18n.language)),
      );
      router.refresh();
    },
    [router, i18n.language],
  );

  const currentSaved = useMemo(
    () => (current ? cities.some((c) => sameCity(c, current)) : false),
    [cities, current],
  );

  return (
    <nav aria-label={t("sidebar.my_cities")}>
      <h4 className="mb-2 px-2 text-xs tracking-[0.12em] text-white/45 uppercase">
        {t("sidebar.my_cities")}
      </h4>

      <ul className="flex flex-col gap-1">
        {cities.length === 0 && (
          <li className="px-2 py-1.5 text-[13px] leading-4 text-white/45">
            {t("sidebar.empty_my_cities")}
          </li>
        )}
        {cities.map((c) => {
          const key = `${c.lat},${c.lon}`;
          const w = weather[key];
          const icon =
            w?.weatherCode !== undefined
              ? getDetailedIconName(w.weatherCode, w.isNight ?? false)
              : null;
          const isActive = current ? sameCity(c, current) : false;
          return (
            <li key={key} className="group relative">
              <button
                type="button"
                onClick={() => openCity(c)}
                className={cx(
                  "relative flex w-full cursor-pointer items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left duration-200",
                  isActive ? "" : "hover:bg-white/5",
                )}
              >
                <span className="relative z-10 h-7 w-7 shrink-0">
                  {icon && (
                    <Image
                      src={`/weather/${icon.code}.png`}
                      alt=""
                      aria-hidden
                      width={28}
                      height={28}
                      className="h-7 w-7 object-contain"
                    />
                  )}
                </span>
                <span className="relative z-10 min-w-0 flex-1">
                  <span className="block truncate text-sm leading-4">
                    {c.cityLabel}
                  </span>
                  {c.country && (
                    <span className="block truncate text-[11px] leading-3.5 text-white/50">
                      {c.country}
                    </span>
                  )}
                </span>
                <span className="relative z-10 pr-1 text-base leading-none font-semibold whitespace-nowrap">
                  {w?.temperature !== undefined
                    ? `${Math.floor(w.temperature)}°`
                    : ""}
                </span>
                {isActive && (
                  <span
                    aria-hidden
                    className="v-row-active absolute inset-0 rounded-2xl border border-transparent"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => removeCity(c)}
                aria-label={t("sidebar.remove_city")}
                title={t("sidebar.remove_city")}
                className="absolute top-1/2 right-1 z-20 hidden h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 text-[10px] leading-none text-white/70 duration-150 group-hover:flex hover:bg-white/25 hover:text-white"
              >
                ✕
              </button>
            </li>
          );
        })}

        <li>
          <button
            type="button"
            onClick={addCurrent}
            disabled={currentSaved}
            className={cx(
              "w-full cursor-pointer rounded-2xl border border-dashed border-white/25 px-2.5 py-2 text-[13px] text-white/55 duration-200",
              currentSaved
                ? "cursor-default opacity-50"
                : "hover:border-white/50 hover:text-white",
            )}
          >
            {currentSaved
              ? t("sidebar.city_added")
              : `+ ${t("sidebar.add_city")}`}
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default SidebarMyCities;
