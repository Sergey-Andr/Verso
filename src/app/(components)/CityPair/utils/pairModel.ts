export type PrecipitationKind = "rain" | "snow" | "storm";

const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const STORM_CODES = new Set([95, 96, 99]);

export const precipitationKind = (code?: number): PrecipitationKind | null => {
  if (!Number.isFinite(code)) return null;
  if (STORM_CODES.has(code as number)) return "storm";
  if (SNOW_CODES.has(code as number)) return "snow";
  if (RAIN_CODES.has(code as number)) return "rain";
  return null;
};

export type PairDifference = {
  direction: "warmer" | "colder" | "same";
  degrees: number;
};

export const temperatureDifference = (
  here: number,
  home: number,
): PairDifference => {
  const degrees = Math.floor(home) - Math.floor(here);

  if (degrees === 0) return { direction: "same", degrees: 0 };

  return {
    direction: degrees > 0 ? "warmer" : "colder",
    degrees: Math.abs(degrees),
  };
};

export type ForecastDay = {
  date: string;
  weatherCode?: number;
};

export type UpcomingPrecipitation = {
  kind: PrecipitationKind;
  date: string;
  daysAhead: number;
};

export const findUpcomingPrecipitation = (
  days: ForecastDay[],
): UpcomingPrecipitation | null => {
  if (!days.length || precipitationKind(days[0].weatherCode)) return null;

  for (let i = 1; i < days.length; i++) {
    const kind = precipitationKind(days[i].weatherCode);
    if (kind) return { kind, date: days[i].date, daysAhead: i };
  }

  return null;
};
