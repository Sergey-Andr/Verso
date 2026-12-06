"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import cx from "clsx";
import { subscription } from "@/services/subscription";
import { setStoredData } from "@/utils/store";
import { REQUESTED_CITIES, cityPagePath } from "@/constants";
import { rememberLatestCity } from "@/app/(components)/MyCities/utils/latestCity";
import { PreparedCities } from "@/types/citySearch";
import { toLanguage } from "@/constants/i18n";
import { findCitiesByName, warmCitySearch } from "@/services/geolocation";
import {
  placeQueryOf,
  translatePlaceNames,
  withPlaceName,
} from "@/services/aiTranslate";
import {
  announceTranslatedCity,
  translateCityInBackground,
} from "@/services/cityLabel";
import { fetchDetailedSummary } from "@/services/forecast";
import { cityWithPlace, countryLabel, placeOf } from "@/services/cityPlace";

type SearchState =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "error"; message: string }
  | { kind: "ok"; items: PreparedCities };

type PreparedCity = PreparedCities[number];

export const shouldTranslate = (s: string | undefined, target: string) => {
  if (!s) return false;
  const latin = /[A-Za-z]/.test(s);
  const hasUk = /[іїєґ]/i.test(s);
  const hasRuOnly = /[ёъыэ]/i.test(s);
  if (target.startsWith("uk")) return latin || hasRuOnly;
  if (target.startsWith("ru")) return latin || hasUk;
  return latin;
};

const SearchCity = ({
  isMobile = false,
  className,
}: {
  isMobile?: boolean;
  className?: string;
}) => {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const inputId = useId();
  const listId = useId();

  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [cityName, setCityName] = useState("");
  const [debounced, setDebounced] = useState("");
  const [highlighted, setHighlighted] = useState<number | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (name: string, delay: number) => {
    setCityName(name);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setDebounced(name), delay);
  };
  useEffect(() => () => timerRef.current && clearTimeout(timerRef.current), []);

  useEffect(() => {
    const ac = new AbortController();

    (async () => {
      try {
        const q = debounced.trim();

        if (q.length === 0) {
          setState({ kind: "idle" });
          if (isMobile) {
            setStoredData(REQUESTED_CITIES, []);
            subscription({ key: REQUESTED_CITIES, value: { status: "empty" } });
          }
          return;
        }

        if (q.length <= 3) {
          warmCitySearch();
          return;
        }

        setState({ kind: "pending" });
        if (isMobile) {
          subscription({ key: REQUESTED_CITIES, value: { status: "pending" } });
        }

        const geoData = await findCitiesByName(q, i18n.language, {
          signal: ac.signal,
        });
        if (ac.signal.aborted) return;

        if (!geoData || geoData.length === 0) {
          setState({
            kind: "error",
            message: t("header.search_city.city_not_found"),
          });
          if (isMobile) {
            subscription({ key: REQUESTED_CITIES, value: { status: "error" } });
          }
          return;
        }

        const base: PreparedCities = geoData.map((g) => ({
          city: g.name ?? "",
          country: countryLabel(g.country, g.country_code, i18n.language) ?? "",
          admin: placeOf(g, i18n.language)?.region ?? "",
          adminId: placeOf(g, i18n.language)?.regionId,
          lat: g.latitude,
          lon: g.longitude,
          geonameId: g.id,
          countryCode: g.country_code,
          featureCode: g.feature_code,
          population: g.population,
          needTranslate: g.needTranslate,
        }));

        const withSummary: PreparedCities = [];
        if (isMobile) {
          const CHUNK = 4;
          for (let i = 0; i < base.length; i += CHUNK) {
            if (ac.signal.aborted) return;
            const slice = base.slice(i, i + CHUNK);
            const results = await Promise.allSettled(
              slice.map((item) =>
                fetchDetailedSummary({
                  lat: item.lat,
                  lon: item.lon,
                  city: item.city,
                }),
              ),
            );
            results.forEach((res, j) => {
              if (res.status !== "fulfilled") {
                console.error(
                  `Summary failed for ${slice[j].city}:`,
                  res.reason,
                );
                return;
              }
              withSummary.push({
                ...res.value,
                country: slice[j].country,
                admin: slice[j].admin,
                adminId: slice[j].adminId,
                geonameId: slice[j].geonameId,
                countryCode: slice[j].countryCode,
                featureCode: slice[j].featureCode,
                population: slice[j].population,
                needTranslate: slice[j].needTranslate,
              } as PreparedCity);
            });
          }
          if (ac.signal.aborted) return;

          if (!withSummary.length) {
            setState({
              kind: "error",
              message: t("header.search_city.city_not_found"),
            });
            subscription({ key: REQUESTED_CITIES, value: { status: "error" } });
            return;
          }

          setStoredData(REQUESTED_CITIES, withSummary);
          subscription({
            key: REQUESTED_CITIES,
            value: { status: "success" },
          });
        } else {
          setState({ kind: "ok", items: base });
          setHighlighted(0);
        }

        const targets = (isMobile ? withSummary : base).filter(
          (x) => x.needTranslate,
        );
        if (targets.length) {
          const labels = await translatePlaceNames(
            targets.map(placeQueryOf),
            i18n.language,
            { signal: ac.signal },
          );
          if (ac.signal.aborted) return;

          const improved: PreparedCities = (isMobile ? withSummary : base).map(
            (x) => (x.needTranslate ? withPlaceName(x, labels) : x),
          );

          if (isMobile) {
            setStoredData(
              REQUESTED_CITIES,
              improved.map((i) => ({ ...i, needTranslate: false })),
            );
            subscription({
              key: REQUESTED_CITIES,
              value: { status: "success" },
            });
          } else {
            setState({
              kind: "ok",
              items: improved.map((i) => ({ ...i, needTranslate: false })),
            });
          }
        }
      } catch (e) {
        if (isMobile) {
          setStoredData(REQUESTED_CITIES, []);
          subscription({
            key: REQUESTED_CITIES,
            value: { status: "error" },
          });
        } else {
          setState({ kind: "ok", items: [] });
        }
      }
    })();

    return () => ac.abort();
  }, [debounced, isMobile, i18n.language, t]);

  const rememberCity = (city: PreparedCity) =>
    rememberLatestCity({
      cityLabel: city.city,
      country: city.country,
      lat: city.lat,
      lon: city.lon,
      geonameId: city.geonameId,
    });

  const submitCity = (city: PreparedCity | undefined) => {
    if (!city) return;

    rememberCity(city);
    translateCityInBackground(city, i18n.language, (translated) => {
      rememberCity(translated);
      announceTranslatedCity(translated, toLanguage(i18n.language));
    });

    router.push(
      cityPagePath(
        { name: city.city, geonameId: city.geonameId, lat: city.lat, lon: city.lon },
        toLanguage(i18n.language),
      ),
    );
    router.refresh();
    setDebounced("");
    setCityName("");
    setState({ kind: "idle" });
    setHighlighted(null);
  };

  const options: PreparedCities =
    state.kind === "ok" ? state.items : ([] as PreparedCities);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (state.kind !== "ok" || options.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((p) =>
        p == null ? 0 : Math.min(p + 1, options.length - 1),
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((p) => (p == null ? 0 : Math.max(p - 1, 0)));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const idx = highlighted ?? 0;
      submitCity(options[idx]);
    } else if (e.key === "Escape") {
      setState({ kind: "idle" });
    }
  };

  const expanded = useMemo(
    () => state.kind === "ok" && options.length > 0,
    [state, options.length],
  );

  return (
    <div className={cx("relative inline h-full", className ?? "w-96")}>
      <label htmlFor={inputId} className="sr-only">
        {t("header.search_city.placeholder")}
      </label>

      <input
        id={inputId}
        ref={inputRef}
        placeholder={t("header.search_city.placeholder")}
        value={cityName}
        onChange={(e) => handleInputChange(e.target.value, 300)}
        onKeyDown={onKeyDown}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-activedescendant={
          expanded && highlighted != null ? `opt-${highlighted}` : undefined
        }
        className="focus-visible:ring-none absolute top-0 left-0 h-full w-full rounded-full p-4 pl-12 placeholder:text-white focus-visible:outline-none"
      />

      <Image
        src="/shared/zoom.svg"
        alt=""
        aria-hidden
        width={24}
        height={24}
        sizes="24px"
        className={cx(
          "absolute top-4 left-4",
          isMobile ? "-translate-y-1/4" : "",
        )}
      />

      {cityName && (
        <button
          onClick={() => {
            setState({ kind: "idle" });
            setDebounced("");
            setCityName("");
            setHighlighted(null);
            inputRef.current?.focus();
          }}
          className="group absolute top-1/2 right-4 z-50 h-4 w-4 -translate-y-1/2 cursor-pointer"
          aria-label={t("header.search_city.actions.clear")}
          type="button"
        >
          <span className="absolute top-1/2 left-1/2 z-10 block h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-full bg-white" />
          <span className="absolute top-1/2 left-1/2 z-10 block h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-white" />
          <div className="bg-violet/60 absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full duration-300 group-hover:scale-100" />
        </button>
      )}

      {!isMobile && state.kind === "ok" && options.length > 0 && (
        <div
          className="absolute top-[calc(100%+1rem)] left-0 h-fit w-full"
          role="listbox"
          id={listId}
          aria-label={t("header.search_city.results")}
        >
          <ul className="h-fit w-full">
            {options.map((city, idx) => (
              <li
                key={`${city.city},${city.country},${city.admin},${city.lat},${city.lon}`}
                id={`opt-${idx}`}
                role="option"
                aria-selected={highlighted === idx}
                onMouseDown={() => submitCity(city)}
                className={cx(
                  "hover:bg-violet/40 relative z-100 cursor-pointer p-2 duration-300 first:rounded-t-xl first:pt-4 last:rounded-b-xl last:pb-4",
                  highlighted === idx ? "bg-violet/30" : "",
                  city.needTranslate ? "text-white/60" : "",
                )}
              >
                {cityWithPlace(city.city, {
                  region: city.admin,
                  country: city.country,
                })}
                <div
                  className={cx(
                    "absolute top-1/2 right-4 z-50 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-white/35 border-t-white",
                    city.needTranslate ? "block animate-spin" : "hidden",
                  )}
                />
              </li>
            ))}
          </ul>
          <div className="bg-violet absolute top-0 left-0 z-80 h-full w-full overflow-hidden rounded-2xl border-1 border-white/50 mix-blend-soft-light brightness-105 contrast-90 backdrop-blur-2xl duration-300" />
        </div>
      )}

      {!isMobile && state.kind === "error" && (
        <div className="absolute top-[calc(100%+1rem)] left-0 h-fit w-full px-4 py-2">
          <p className="relative z-20">{state.message}</p>
          <div className="bg-violet absolute top-0 left-0 z-10 h-full w-full overflow-hidden rounded-2xl border-1 border-white/50 mix-blend-soft-light brightness-105 contrast-90 backdrop-blur-2xl duration-300" />
        </div>
      )}

      {!isMobile && state.kind === "pending" && (
        <div className="absolute top-[calc(100%+1rem)] left-0 h-32 w-full px-4 py-2">
          <div
            className="loader top-1/2 left-1/2 z-110 -translate-x-1/2 -translate-y-1/2"
            style={{ ["--loader-size" as any]: "64px" }}
          />
          <div className="bg-violet absolute top-0 left-0 z-100 h-full w-full overflow-hidden rounded-2xl border-1 border-white/50 mix-blend-soft-light brightness-105 contrast-90 backdrop-blur-2xl duration-300" />
        </div>
      )}

      {isMobile ? (
        <>
          <div className="bg-dark-indigo focus-visible:ring-none relative -z-1 h-full w-full rounded-xl p-4 shadow-[inset_3px_5px_5px_#000000]/25" />
        </>
      ) : (
        <>
          <div className="bg-dark-indigo border-soft-purple focus-visible:ring-none relative -z-1 h-full w-full rounded-full border-2 p-4 mix-blend-soft-light brightness-122 contrast-75 backdrop-blur-xl" />
          <div className="border-soft-purple pointer-events-none absolute top-0 left-0 h-full w-full rounded-full border-2 mix-blend-overlay" />
          <div className="bg-violet/50 absolute top-0 left-0 -z-2 h-full w-full rounded-3xl blur-2xl" />
        </>
      )}
    </div>
  );
};

export default SearchCity;
