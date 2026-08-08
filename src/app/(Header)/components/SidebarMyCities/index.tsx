"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import cx from "clsx";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { toLanguage } from "@/constants/i18n";
import {
  FIRST_CITY,
  LATEST_CITY,
  MY_CITIES,
  MY_CITIES_ROLE_INTRO,
  cityPagePath,
} from "@/constants";
import {
  getCookie,
  getStoredData,
  safeJsonParse,
  setCookie,
  setStoredData,
} from "@/utils/store";
import { fetchDetailedSummary } from "@/services/forecast";
import { resolveIsNight } from "@/utils/dayNight";
import { publish, useSubscription } from "@/providers/WebSocketProvider";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";
import CityRow from "@/app/(Header)/components/SidebarMyCities/components/CityRow";
import RoleDialog from "@/app/(Header)/components/SidebarMyCities/components/RoleDialog";
import {
  CityRole,
  CityWeather,
  StoredCity,
} from "@/app/(Header)/components/SidebarMyCities/types";
import {
  cityKey,
  sameCity,
} from "@/app/(Header)/components/SidebarMyCities/utils/sameCity";
import {
  moveHome,
  readStoredCities,
  setRole,
  sortCities,
  withHomeMark,
} from "@/app/(Header)/components/SidebarMyCities/utils/roles";

type OpenDialog = {
  mode: "intro" | "edit";
  city: StoredCity;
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
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  useEffect(() => {
    setCities(readStoredCities(getStoredData(MY_CITIES)));
  }, []);

  useEffect(() => {
    setCurrent(readLatest());
  }, [pathname]);

  useSubscription(CITY_LABEL, () => setCurrent(readLatest()));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const c of cities) {
        const key = cityKey(c);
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
    const normalized = withHomeMark(next);
    setCities(normalized);
    setStoredData(MY_CITIES, normalized);
  }, []);

  const addCurrent = useCallback(() => {
    const latest = readLatest();
    if (!latest?.cityLabel) return;
    if (cities.some((c) => sameCity(c, latest))) return;

    if (getStoredData(MY_CITIES_ROLE_INTRO) === true) {
      persist([...cities, latest]);
      return;
    }

    setDialog({ mode: "intro", city: latest });
  }, [cities, persist]);

  const saveRole = useCallback(
    (role: CityRole) => {
      if (!dialog) return;

      if (dialog.mode === "intro") {
        persist([...cities, { ...dialog.city, role }]);
        setStoredData(MY_CITIES_ROLE_INTRO, true);
      } else {
        persist(setRole(cities, dialog.city, role));
      }

      setDialog(null);
    },
    [cities, dialog, persist],
  );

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
        cityPagePath(
          city.cityLabel,
          city.lat,
          city.lon,
          toLanguage(i18n.language),
        ),
      );
      router.refresh();
    },
    [router, i18n.language],
  );

  const ordered = useMemo(() => sortCities(cities), [cities]);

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
        {ordered.map((c) => (
          <CityRow
            key={cityKey(c)}
            city={c}
            weather={weather[cityKey(c)]}
            isActive={current ? sameCity(c, current) : false}
            onOpen={() => openCity(c)}
            onEditRole={() => setDialog({ mode: "edit", city: c })}
            onCompareWith={() => persist(moveHome(cities, c))}
            onDelete={() => removeCity(c)}
          />
        ))}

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

      <RoleDialog
        open={Boolean(dialog)}
        mode={dialog?.mode ?? "edit"}
        cityLabel={dialog?.city.cityLabel ?? ""}
        initialRole={dialog?.city.role}
        onSave={saveRole}
        onClose={() => setDialog(null)}
      />
    </nav>
  );
};

export default SidebarMyCities;
