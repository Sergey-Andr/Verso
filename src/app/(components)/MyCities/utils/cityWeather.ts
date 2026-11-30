import {
  CityWeather,
  StoredCity,
} from "@/app/(components)/MyCities/types";
import { resolveIsNight } from "@/utils/dayNight";
import { shownTemperature } from "@/utils/displayTemperature";

export type CitySummary = {
  weatherCode?: unknown;
  temperature?: unknown;
  timezone?: string;
  utcOffsetSeconds?: number;
};

const isFiniteNumber = (value: unknown): value is number =>
  Number.isFinite(value);

export const cityWeatherFromSummary = (
  city: StoredCity,
  summary: CitySummary,
): CityWeather => {
  if (
    !isFiniteNumber(summary.weatherCode) ||
    !isFiniteNumber(summary.temperature)
  ) {
    return { status: "error" };
  }

  return {
    status: "ready",
    weatherCode: summary.weatherCode,
    temperature: summary.temperature,
    isNight: resolveIsNight({
      lat: city.lat,
      lon: city.lon,
      timezone: summary.timezone,
      utcOffsetSeconds: summary.utcOffsetSeconds,
    }),
  };
};

export const shownCityTemperature = (
  city: Pick<StoredCity, "lat">,
  ready: { temperature: number; isNight: boolean },
  at: Date = new Date(),
): number =>
  shownTemperature(ready.temperature, {
    latitude: city.lat,
    at,
    isNight: ready.isNight,
  });

