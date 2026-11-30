import { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import {
  collectEvents,
  DayEvent,
} from "@/app/(components)/Compare/utils/dayEvents";
import {
  classifySide,
  seasonOf,
} from "@/app/(components)/Compare/utils/sideMode";
import { numberOrNull } from "@/utils/numberOrNull";
import { resolveIsNight } from "@/utils/dayNight";
import { solarBounds } from "@/utils/solar";
import { countryOfTimezone } from "@/utils/displayTemperature";

type Summary = Awaited<
  ReturnType<typeof import("@/services/forecast").fetchDetailedSummary>
>;

const MINUTES_IN_HOUR = 60;

const sunTimes = (
  lat: number,
  lon: number,
  todayKey: string,
  utcOffsetSeconds: number | undefined,
): {
  sunsetHour: number | null;
  sunriseHour: number | null;
  daylightHours: number | null;
} => {
  const bounds = solarBounds(lat, lon, todayKey, utcOffsetSeconds ?? 0);

  if (bounds.kind === "polar-day")
    return { sunsetHour: null, sunriseHour: null, daylightHours: 24 };
  if (bounds.kind === "polar-night")
    return { sunsetHour: null, sunriseHour: null, daylightHours: 0 };

  return {
    sunsetHour: bounds.sunsetMin / MINUTES_IN_HOUR,
    sunriseHour: bounds.sunriseMin / MINUTES_IN_HOUR,
    daylightHours: (bounds.sunsetMin - bounds.sunriseMin) / MINUTES_IN_HOUR,
  };
};

export const sideFromSummary = (
  summary: Summary,
  lat: number,
  lon: number,
): {
  facts: SideFacts;
  events: DayEvent[];
  tomorrow: Summary["tomorrow"];
  sunriseHour: number | null;
} => {
  const facts: SideFacts = {
    weatherCode: Number(summary.weatherCode),
    temperature: Number(summary.temperature),
    windSpeed: Number(summary.windSpeed) || 0,
    isNight: resolveIsNight({
      lat,
      lon,
      timezone: summary.timezone,
      utcOffsetSeconds: summary.utcOffsetSeconds,
    }),
    windNow: summary.windNow,
    apparentTemperature: summary.apparentTemperature,
    humidity: summary.humidity,
    uvIndexMax: summary.uvIndexMax,
    tempMin: numberOrNull(summary.tempMin),
    tempMax: numberOrNull(summary.tempMax),
    precipitation: numberOrNull(summary.precipitation),
    latitude: lat,
    gusts: summary.gusts,
    snowDepth: summary.snowDepth,
    utcOffset: numberOrNull(summary.utcOffsetSeconds),
    countryCode: countryOfTimezone(summary.timezone),
  };

  const season = seasonOf(lat);
  const { sunsetHour, sunriseHour, daylightHours } = sunTimes(
    lat,
    lon,
    summary.todayKey,
    summary.utcOffsetSeconds,
  );

  return {
    facts,
    tomorrow: summary.tomorrow,
    sunriseHour,
    events: collectEvents({
      facts,
      season,
      mode: classifySide(facts, season),
      hour: summary.cityHour,
      curve: summary.hourly,
      tomorrow: summary.tomorrow,
      sunsetHour,
      daylightHours,
    }),
  };
};
