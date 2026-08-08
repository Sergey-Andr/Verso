"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MY_CITIES } from "@/constants";
import { getStoredData } from "@/utils/store";
import { fetchDetailedSummary } from "@/services/forecast";
import { useSubscription } from "@/providers/WebSocketProvider";
import {
  CityWeather,
  StoredCity,
} from "@/app/(components)/MyCities/types";
import { readStoredCities } from "@/app/(components)/MyCities/utils/roles";
import { cityWeatherFromSummary } from "@/app/(components)/MyCities/utils/cityWeather";
import { ForecastDay } from "@/app/(components)/CityPair/utils/pairModel";

const FORECAST_DAYS = 7;

export const useHomeCity = () => {
  const [cities, setCities] = useState<StoredCity[]>([]);
  const [weather, setWeather] = useState<CityWeather | null>(null);
  const [week, setWeek] = useState<ForecastDay[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setCities(readStoredCities(getStoredData(MY_CITIES)));
  }, []);

  useSubscription(MY_CITIES, (next) => setCities(next));

  const city = useMemo(
    () => cities.find((entry) => entry.isHome) ?? null,
    [cities],
  );

  useEffect(() => {
    if (!city) {
      setWeather(null);
      setWeek([]);
      return;
    }

    let cancelled = false;
    setWeather({ status: "loading" });

    (async () => {
      try {
        const summary = await fetchDetailedSummary({
          lat: city.lat,
          lon: city.lon,
          city: city.cityLabel,
          days: FORECAST_DAYS,
        });
        if (cancelled) return;
        setWeather(cityWeatherFromSummary(city, summary));
        setWeek(summary.daily ?? []);
      } catch {
        if (cancelled) return;
        setWeather({ status: "error" });
        setWeek([]);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city?.lat, city?.lon, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return {
    city,
    weather,
    week,
    hasCityWithoutRole: cities.some((entry) => !entry.role),
    retry,
  };
};
