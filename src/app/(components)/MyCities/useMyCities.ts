"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  FIRST_CITY,
  LATEST_CITY,
  MY_CITIES,
  MY_CITIES_ROLE_INTRO,
} from "@/constants";
import { toLanguage } from "@/constants/i18n";
import {
  getCookie,
  getStoredData,
  safeJsonParse,
  setStoredData,
} from "@/utils/store";
import { forgetMachineNamesInBrowser } from "@/services/machineNames";
import { localizePlace } from "@/services/placeNames";
import { fetchDetailedSummary } from "@/services/forecast";
import { publish, useSubscription } from "@/providers/WebSocketProvider";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";
import {
  CityRole,
  CityWeather,
  StoredCity,
} from "@/app/(components)/MyCities/types";
import {
  adoptGeonameId,
  cityKey,
  sameCity,
} from "@/app/(components)/MyCities/utils/sameCity";
import {
  parseLatestCity,
  rememberLatestCity,
} from "@/app/(components)/MyCities/utils/latestCity";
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

export const readLatestCity = (): StoredCity | null =>
  parseLatestCity(
    safeJsonParse<any>(getCookie(LATEST_CITY)) ??
      safeJsonParse<any>(getCookie(FIRST_CITY)),
  );

const saveStoredCities = (cities: StoredCity[]): StoredCity[] => {
  const normalized = withHomeMark(cities);
  setStoredData(MY_CITIES, normalized);
  publish(MY_CITIES, normalized);
  return normalized;
};

const nameRevertedCities = async (keys: string[], lang: string) => {
  const reverted = readStoredCities(getStoredData(MY_CITIES)).filter(
    (city) => keys.includes(cityKey(city)) && !city.geonameId,
  );
  const found: StoredCity[] = [];
  for (const city of reverted) {
    try {
      const place = await localizePlace(
        { label: city.cityLabel, lat: city.lat, lon: city.lon },
        toLanguage(lang),
      );
      if (place) found.push({ ...city, geonameId: place.id, cityLabel: place.name });
    } catch {}
  }
  if (!found.length) return;

  let next = readStoredCities(getStoredData(MY_CITIES));
  for (const place of found) {
    const adopted = adoptGeonameId(next, place);
    if (adopted === next) continue;
    next = adopted.map((city) =>
      city.geonameId === place.geonameId
        ? { ...city, cityLabel: place.cityLabel }
        : city,
    );
  }
  saveStoredCities(next);
};

export const storeCity = (city: StoredCity): boolean => {
  const stored = readStoredCities(getStoredData(MY_CITIES));
  if (stored.some((entry) => sameCity(entry, city))) {
    const adopted = adoptGeonameId(stored, city);
    if (adopted !== stored) saveStoredCities(adopted);
    return false;
  }
  saveStoredCities([...stored, city]);
  return true;
};

export const isCityStored = (city: StoredCity): boolean =>
  readStoredCities(getStoredData(MY_CITIES)).some((entry) =>
    sameCity(entry, city),
  );

export const useMyCities = () => {
  const pathname = usePathname();
  const { i18n } = useTranslation();
  const [cities, setCities] = useState<StoredCity[]>([]);
  const [weather, setWeather] = useState<Record<string, CityWeather>>({});
  const [current, setCurrent] = useState<StoredCity | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [compareTarget, setCompareTarget] = useState<StoredCity | null>(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    const report = forgetMachineNamesInBrowser();
    setCities(readStoredCities(getStoredData(MY_CITIES)));
    if (report?.myCities.length)
      void nameRevertedCities(report.myCities, i18n.language);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    setCities(saveStoredCities(next));
  }, []);

  useEffect(() => {
    if (!current?.geonameId) return;
    const adopted = adoptGeonameId(cities, current);
    if (adopted !== cities) persist(adopted);
  }, [cities, current, persist]);

  const addCurrent = useCallback(() => {
    const latest = readLatestCity();
    if (!latest?.cityLabel) return;
    if (cities.some((city) => sameCity(city, latest))) {
      const adopted = adoptGeonameId(cities, latest);
      if (adopted !== cities) persist(adopted);
      return;
    }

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
    rememberLatestCity(city);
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
