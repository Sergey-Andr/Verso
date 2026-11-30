"use client";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StoredCity } from "@/app/(components)/MyCities/types";
import { PanelWeather } from "@/app/(components)/Compare/ComparePanel";
import { PointWeather } from "@/app/(components)/Compare/useCompareImage";
import {
  resolveBackdrop,
  sharesOneSky,
} from "@/app/(components)/Compare/backdrop";
import {
  temperatureDelta,
  SideFacts,
} from "@/app/(components)/Compare/utils/compareModel";
import { compareVerdict } from "@/app/(components)/Compare/utils/compareText";

export type SideState = {
  weather: (PanelWeather & PointWeather) | null;
  failed: boolean;
};

const EMPTY_SIDE: SideState = { weather: null, failed: false };

type Point = Pick<StoredCity, "lat" | "lon" | "cityLabel">;

const loadSide = async (city: Point): Promise<PointWeather> => {
  const response = await fetch(
    `/api/compare/summary?lat=${city.lat}&lon=${city.lon}&city=${encodeURIComponent(
      city.cityLabel,
    )}`,
  );
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as PointWeather;
};

const facts = (
  side: SideState,
  city: { lat: number | string } | null,
): SideFacts | null =>
  side.weather
    ? {
        weatherCode: side.weather.weatherCode,
        temperature: side.weather.temperature,
        windSpeed: side.weather.windSpeed,
        isNight: side.weather.isNight,
        windNow: side.weather.windNow,
        apparentTemperature: side.weather.apparentTemperature,
        humidity: side.weather.humidity,
        uvIndexMax: side.weather.uvIndexMax,
        tempMin: side.weather.tempMin,
        tempMax: side.weather.tempMax,
        precipitation: side.weather.precipitation,
        gusts: side.weather.gusts,
        snowDepth: side.weather.snowDepth,
        utcOffset: side.weather.utcOffset,
        countryCode: side.weather.countryCode,
        latitude: city ? Number(city.lat) : null,
      }
    : null;

export const useComparePair = (
  left: StoredCity | null,
  right: StoredCity | null,
  active: boolean,
  compact: boolean,
) => {
  const { t } = useTranslation();
  const [sides, setSides] = useState<{ left: SideState; right: SideState }>({
    left: EMPTY_SIDE,
    right: EMPTY_SIDE,
  });

  const [aLat, aLon, aLabel] = [left?.lat, left?.lon, left?.cityLabel];
  const [bLat, bLon, bLabel] = [right?.lat, right?.lon, right?.cityLabel];

  useEffect(() => {
    if (
      !active ||
      aLat === undefined ||
      aLon === undefined ||
      aLabel === undefined ||
      bLat === undefined ||
      bLon === undefined ||
      bLabel === undefined
    )
      return;

    let cancelled = false;
    setSides({ left: EMPTY_SIDE, right: EMPTY_SIDE });

    const load = async (city: Point, key: "left" | "right") => {
      try {
        const weather = await loadSide(city);
        if (cancelled) return;
        setSides((prev) => ({ ...prev, [key]: { failed: false, weather } }));
      } catch {
        if (cancelled) return;
        setSides((prev) => ({
          ...prev,
          [key]: { weather: null, failed: true },
        }));
      }
    };

    load({ lat: aLat, lon: aLon, cityLabel: aLabel }, "left");
    load({ lat: bLat, lon: bLon, cityLabel: bLabel }, "right");

    return () => {
      cancelled = true;
    };
  }, [active, aLat, aLon, aLabel, bLat, bLon, bLabel]);

  const oneSky = useMemo(() => {
    const a = sides.left.weather;
    const b = sides.right.weather;
    if (compact || !a || !b) return false;
    return sharesOneSky(
      resolveBackdrop(a.weatherCode, a.isNight),
      resolveBackdrop(b.weatherCode, b.isNight),
    );
  }, [sides, compact]);

  const delta = useMemo(() => {
    const a = facts(sides.left, left);
    const b = facts(sides.right, right);
    return a && b ? temperatureDelta(a, b) : null;
  }, [sides, left, right]);

  const verdict = useMemo(() => {
    const a = facts(sides.left, left);
    const b = facts(sides.right, right);
    if (!a || !b || !left || !right) return "";

    return compareVerdict(a, b, {
      left: left.cityLabel,
      right: right.cityLabel,
    })
      .map((part) => t(part.key, part.vars))
      .filter(Boolean)
      .join(" ");
  }, [sides, left, right, t]);

  return { sides, oneSky, delta, verdict };
};

export type ComparePairState = ReturnType<typeof useComparePair>;
