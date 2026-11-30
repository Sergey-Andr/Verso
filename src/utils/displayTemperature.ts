import warmSeasonTable from "@/utils/warmSeason.json";

export type TemperatureRounding = "up" | "down" | "nearest";

export type TemperaturePlace = {
  countryCode?: string | null;
  timezone?: string | null;
  latitude?: number | null;
};

export type TemperatureMoment = TemperaturePlace & { dateKey: string };

export type WarmSeason = { always: true } | { from: string; to: string };

type CountryEntry = { always?: boolean; from?: string; to?: string };

const COUNTRIES = warmSeasonTable.countries as Record<string, CountryEntry>;
const ZONES = warmSeasonTable.zones as Record<string, string>;

const NORTHERN_EXAMPLE: WarmSeason = { from: "04-15", to: "09-30" };
const SOUTHERN_EXAMPLE: WarmSeason = { from: "10-15", to: "03-31" };

const ROUND: Record<TemperatureRounding, (value: number) => number> = {
  up: Math.ceil,
  down: Math.floor,
  nearest: Math.round,
};

export const countryOfTimezone = (
  timezone: string | null | undefined,
): string | null => (timezone ? (ZONES[timezone] ?? null) : null);

export const warmSeasonOf = (place: TemperaturePlace): WarmSeason => {
  const country = place.countryCode || countryOfTimezone(place.timezone);
  const entry = country ? COUNTRIES[country.toUpperCase()] : undefined;
  if (entry?.always) return { always: true };
  if (entry?.from && entry?.to) return { from: entry.from, to: entry.to };
  return typeof place.latitude === "number" && place.latitude < 0
    ? SOUTHERN_EXAMPLE
    : NORTHERN_EXAMPLE;
};

const isWithin = (monthDay: string, season: WarmSeason): boolean => {
  if ("always" in season) return true;
  return season.from <= season.to
    ? monthDay >= season.from && monthDay <= season.to
    : monthDay >= season.from || monthDay <= season.to;
};

export const temperatureRounding = (
  moment: TemperatureMoment,
): TemperatureRounding =>
  isWithin(moment.dateKey.slice(5, 10), warmSeasonOf(moment)) ? "up" : "down";

export const roundTemperature = (
  value: number,
  rounding: TemperatureRounding,
): number => {
  const rounded = ROUND[rounding](value);
  return rounded === 0 ? 0 : rounded;
};

export const shownTemperature = (
  value: number,
  moment: TemperatureMoment,
): number => roundTemperature(value, temperatureRounding(moment));

export const dateKeyAt = (
  at: Date,
  utcOffsetSeconds?: number | null,
): string =>
  new Date(
    at.getTime() +
      (typeof utcOffsetSeconds === "number" && Number.isFinite(utcOffsetSeconds)
        ? utcOffsetSeconds * 1000
        : 0),
  )
    .toISOString()
    .slice(0, 10);

export const dayMoment = (day: {
  date: string;
  timezone?: string;
  lat?: number;
}): TemperatureMoment => ({
  timezone: day.timezone,
  latitude: day.lat,
  dateKey: day.date,
});

export const nowMoment = (
  place: TemperaturePlace & { utcOffsetSeconds?: number | null },
  at: Date = new Date(),
): TemperatureMoment => ({
  countryCode: place.countryCode,
  timezone: place.timezone,
  latitude: place.latitude,
  dateKey: dateKeyAt(at, place.utcOffsetSeconds),
});
