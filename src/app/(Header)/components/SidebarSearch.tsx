"use client";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import cx from "clsx";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { toLanguage } from "@/constants/i18n";
import { cityPagePath } from "@/constants";
import { rememberLatestCity } from "@/app/(components)/MyCities/utils/latestCity";
import { PreparedCities } from "@/types/citySearch";
import { findCitiesByName, warmCitySearch } from "@/services/geolocation";
import { publish } from "@/providers/WebSocketProvider";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";
import { placeLabel, placeOf } from "@/services/cityPlace";
import { translateBatch } from "@/services/aiTranslate";

type SearchState =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "error"; message: string }
  | { kind: "ok"; items: PreparedCities };

type PreparedCity = PreparedCities[number];

type Props = {
  onActiveChange: (active: boolean) => void;
};

const SidebarSearch = ({ onActiveChange }: Props) => {
  const router = useRouter();
  const { t, i18n } = useTranslation();

  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [cityName, setCityName] = useState("");
  const [debounced, setDebounced] = useState("");
  const [highlighted, setHighlighted] = useState<number | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const active = cityName.trim().length > 0;
  useEffect(() => onActiveChange(active), [active, onActiveChange]);

  const handleInputChange = (name: string) => {
    setCityName(name);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setDebounced(name), 300);
  };
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      try {
        const q = debounced.trim();
        if (q.length === 0) {
          setState({ kind: "idle" });
          return;
        }
        if (q.length <= 3) {
          warmCitySearch();
          return;
        }

        setState({ kind: "pending" });
        const geoData = await findCitiesByName(q, i18n.language, {
          signal: ac.signal,
        });
        if (ac.signal.aborted) return;

        if (!geoData || geoData.length === 0) {
          setState({
            kind: "error",
            message: t("header.search_city.city_not_found"),
          });
          return;
        }

        const base: PreparedCities = geoData.map((g) => ({
          city: g.name ?? "",
          country: g.country ?? "",
          admin: placeOf(g)?.region ?? "",
          lat: g.latitude,
          lon: g.longitude,
          geonameId: g.id,
          needTranslate: g.needTranslate,
        }));
        setState({ kind: "ok", items: base });
        setHighlighted(0);

        const targets = base.filter((x) => x.needTranslate);
        if (targets.length) {
          const pack = targets.map((x) => `${x.city}|${x.country}|${x.admin}`);
          const map = await translateBatch(pack, i18n.language, {
            signal: ac.signal,
          });
          if (ac.signal.aborted) return;
          setState({
            kind: "ok",
            items: base.map((x) => {
              if (!x.needTranslate) return x;
              const key = `${x.city}|${x.country}|${x.admin}`;
              const tr = map[key];
              return tr
                ? {
                    ...x,
                    city: tr.city || x.city,
                    country: tr.country || x.country,
                    admin: tr.admin || x.admin,
                    needTranslate: false,
                  }
                : { ...x, needTranslate: false };
            }),
          });
        }
      } catch {
        if (!ac.signal.aborted) setState({ kind: "ok", items: [] });
      }
    })();
    return () => ac.abort();
  }, [debounced, i18n.language, t]);

  const clear = () => {
    setCityName("");
    setDebounced("");
    setState({ kind: "idle" });
    setHighlighted(null);
  };

  const submitCity = (city: PreparedCity | undefined) => {
    if (!city) return;
    rememberLatestCity({
      cityLabel: city.city,
      country: city.country,
      lat: city.lat,
      lon: city.lon,
      geonameId: city.geonameId,
    });
    publish(CITY_LABEL, city.city);
    router.push(
      cityPagePath(
        { name: city.city, geonameId: city.geonameId, lat: city.lat, lon: city.lon },
        toLanguage(i18n.language),
      ),
    );
    router.refresh();
    clear();
  };

  const options: PreparedCities = state.kind === "ok" ? state.items : [];

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      clear();
      inputRef.current?.blur();
      return;
    }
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
      submitCity(options[highlighted ?? 0]);
    }
  };

  return (
    <>
      <div
        className={cx(
          "flex h-11 w-full shrink-0 items-center gap-2.5 rounded-xl border px-3 duration-200",
          "border-[rgba(179,151,253,.22)] bg-[rgba(10,8,29,.5)]",
          "focus-within:border-[rgba(179,151,253,.5)] focus-within:shadow-[0_0_16px_rgba(139,92,246,.22)]",
          "hover:border-[rgba(179,151,253,.42)]",
        )}
      >
        <Image
          src="/shared/zoom.svg"
          alt=""
          aria-hidden
          width={16}
          height={16}
          className="shrink-0 opacity-75"
        />
        <input
          ref={inputRef}
          value={cityName}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t("header.search_city.placeholder")}
          aria-label={t("header.search_city.placeholder")}
          className="w-full min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/40"
        />
        {active ? (
          <button
            type="button"
            onClick={clear}
            aria-label={t("header.search_city.actions.clear")}
            className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md bg-[rgba(151,120,244,.16)] text-[11px] leading-none text-white/70 hover:text-white"
          >
            ✕
          </button>
        ) : (
          <span className="v-kbd shrink-0">Ctrl K</span>
        )}
      </div>

      {active && (
        <div className="relative z-10 -mx-2 mt-5 flex-1 overflow-y-auto px-2 [scrollbar-color:rgba(179,151,253,.3)_transparent] [scrollbar-width:thin]">
          <h4 className="mb-2 px-2 text-xs tracking-[0.12em] text-white/45 uppercase">
            {t("header.search_city.results")}
          </h4>

          {state.kind === "pending" && (
            <div className="relative h-24">
              <div
                className="loader top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ ["--loader-size" as any]: "48px" }}
              />
            </div>
          )}

          {state.kind === "error" && (
            <p className="px-2 py-2 text-[13px] leading-4 text-white/45">
              {state.message}
            </p>
          )}

          {state.kind === "ok" && options.length === 0 && (
            <p className="px-2 py-2 text-[13px] leading-4 text-white/45">
              {t("header.search_city.city_not_found")}
            </p>
          )}

          {state.kind === "ok" && options.length > 0 && (
            <ul className="flex flex-col gap-1">
              {options.map((city, idx) => (
                <li key={`${city.city},${city.lat},${city.lon}`}>
                  <button
                    type="button"
                    onMouseEnter={() => setHighlighted(idx)}
                    onClick={() => submitCity(city)}
                    className={cx(
                      "relative flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-2 text-left duration-150",
                      highlighted === idx ? "v-row-active" : "hover:bg-white/5",
                      city.needTranslate && "text-white/60",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm leading-4">
                        {city.city}
                      </span>
                      <span className="block truncate text-[11px] leading-3.5 text-white/50">
                        {placeLabel(city.city, {
                          region: city.admin,
                          country: city.country,
                        })}
                      </span>
                    </span>
                    <span
                      className={cx(
                        "h-4 w-4 shrink-0 rounded-full border-2 border-white/35 border-t-white",
                        city.needTranslate ? "block animate-spin" : "hidden",
                      )}
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
};

export default SidebarSearch;
