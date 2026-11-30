"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  FIRST_CITY,
  LATEST_CITY,
  MY_CITIES,
  MY_CITIES_ROLE_INTRO,
} from "@/constants";
import {
  getCookie,
  getStoredData,
  safeJsonParse,
  setCookie,
  setStoredData,
} from "@/utils/store";
import { fetchDetailedSummary } from "@/services/forecast";
import { coarsenPoint } from "@/utils/coordinates";
import { publish, useSubscription } from "@/providers/WebSocketProvider";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";
import {
  CityRole,
  CityWeather,
  StoredCity,
} from "@/app/(components)/MyCities/types";
import { cityKey, sameCity } from "@/app/(components)/MyCities/utils/sameCity";
import { cityWeatherFromSummary } from "@/app/(components)/MyCities/utils/cityWeather";
import {
  moveHome,
  readStoredCities,
  setRole,
  sortCities,
  withHomeMark,
} from "@/app/(components)/MyCities/utils/roles";

export type OpenDialog = {
  mode: "intro" | "edit";
  city: StoredCity;
};

export const readLatestCity = (): StoredCity | null => {
  const parsed =
    safeJsonParse<any>(getCookie(LATEST_CITY)) ??
    safeJsonParse<any>(getCookie(FIRST_CITY));
  if (!parsed?.lat || !parsed?.lon) return null;
  return coarsenPoint({
    cityLabel: parsed.cityLabel || parsed.cityEn || "",
    country: parsed.country,
    lat: +parsed.lat,
    lon: +parsed.lon,
  });
};

export const storeCity = (city: StoredCity): boolean => {
  const stored = readStoredCities(getStoredData(MY_CITIES));
  if (stored.some((entry) => sameCity(entry, city))) return false;
  const next = withHomeMark([...stored, city]);
  setStoredData(MY_CITIES, next);
  publish(MY_CITIES, next);
  return true;
};

export const isCityStored = (city: StoredCity): boolean =>
  readStoredCities(getStoredData(MY_CITIES)).some((entry) =>
    sameCity(entry, city),
  );

export const useMyCities = () => {
  const pathname = usePathname();
  const [cities, setCities] = useState<StoredCity[]>([]);
  const [weather, setWeather] = useState<Record<string, CityWeather>>({});
  const [current, setCurrent] = useState<StoredCity | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [compareTarget, setCompareTarget] = useState<StoredCity | null>(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    setCities(readStoredCities(getStoredData(MY_CITIES)));
  }, []);

  useEffect(() => {
    setCurrent(readLatestCity());
  }, [pathname]);

  useSubscription(CITY_LABEL, () => setCurrent(readLatestCity()));

  useSubscription(MY_CITIES, () =>
    setCities(readStoredCities(getStoredData(MY_CITIES))),
  );

  useEffect(() => {
    const pending = cities.filter(
      (city) => weather[cityKey(city)]?.status !== "ready",
    );
    if (!pending.length) return;

    let cancelled = false;

    setWeather((prev) => {
      const next = { ...prev };
      for (const city of pending) next[cityKey(city)] = { status: "loading" };
      return next;
    });

    (async () => {
      for (const city of pending) {
        const key = cityKey(city);
        try {
          const summary = await fetchDetailedSummary({
            lat: city.lat,
            lon: city.lon,
            city: city.cityLabel,
          });
          if (cancelled) return;
          setWeather((prev) => ({
            ...prev,
            [key]: cityWeatherFromSummary(city, summary),
          }));
        } catch {
          if (cancelled) return;
          setWeather((prev) => ({ ...prev, [key]: { status: "error" } }));
        }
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
    publish(MY_CITIES, normalized);
  }, []);

  const addCurrent = useCallback(() => {
    const latest = readLatestCity();
    if (!latest?.cityLabel) return;
    if (cities.some((city) => sameCity(city, latest))) return;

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
      persist(cities.filter((entry) => !sameCity(entry, city)));
    },
    [cities, persist],
  );

  const compareWith = useCallback(
    (city: StoredCity) => persist(moveHome(cities, city)),
    [cities, persist],
  );

  const rememberCity = useCallback((city: StoredCity) => {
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
  }, []);

  const ordered = useMemo(() => sortCities(cities), [cities]);

  const comparable = useMemo(
    () => ordered.filter((city) => !current || !sameCity(city, current)),
    [ordered, current],
  );

  const openCompare = useCallback(
    (city?: StoredCity) => {
      const target =
        city ??
        comparable.find((entry) => entry.isHome) ??
        comparable[0] ??
        null;
      setCompareTarget(target);
      setComparing(true);
    },
    [comparable],
  );

  const currentSaved = useMemo(
    () => (current ? cities.some((city) => sameCity(city, current)) : false),
    [cities, current],
  );

  const isActive = useCallback(
    (city: StoredCity) => (current ? sameCity(city, current) : false),
    [current],
  );

  return {
    cities: ordered,
    isEmpty: cities.length === 0,
    weather,
    currentSaved,
    isActive,
    dialog,
    here: current,
    comparable,
    comparing,
    compareTarget,
    openCompare,
    selectCompare: setCompareTarget,
    closeCompare: () => setComparing(false),
    addCurrent,
    editRole: (city: StoredCity) => setDialog({ mode: "edit", city }),
    closeDialog: () => setDialog(null),
    saveRole,
    compareWith,
    removeCity,
    rememberCity,
  };
};
