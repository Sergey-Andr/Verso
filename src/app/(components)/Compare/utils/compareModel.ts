import { dateKeyAt, shownTemperature } from "@/utils/displayTemperature";

export type Side = "left" | "right";

export type PrecipitationKind = "rain" | "snow" | "storm";

export type SideFacts = {
  weatherCode: number;
  temperature: number;
  windSpeed: number;
  isNight: boolean;
  windNow?: number | null;
  apparentTemperature?: number | null;
  humidity?: number | null;
  uvIndexMax?: number | null;
  tempMin?: number | null;
  tempMax?: number | null;
  precipitation?: number | null;
  latitude?: number | null;
  gusts?: number | null;
  snowDepth?: number | null;
  utcOffset?: number | null;
};

export type Hero =
  | { kind: "storm"; side: Side }
  | {
      kind: "precipitation";
      wet: Side;
      dry: Side;
      precipitation: PrecipitationKind;
    }
  | { kind: "temperature"; warm: Side; degrees: number }
  | { kind: "daynight"; night: Side; day: Side }
  | { kind: "same" };

export type Activity = { kind: "beach" | "walk"; side: Side } | null;

const RAIN_CODES = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82,
]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const STORM_CODES = new Set([95, 96, 99]);

const CLEAR_CODES = new Set([0, 1]);

const NOTABLE_DEGREES = 5;
const NOTICEABLE_DEGREES = 2;
const BEACH_DEGREES = 25;
const WALK_DEGREES = 15;
const CALM_WIND = 20;

export const precipitationKind = (code: number): PrecipitationKind | null => {
  if (!Number.isFinite(code)) return null;
  if (STORM_CODES.has(code)) return "storm";
  if (SNOW_CODES.has(code)) return "snow";
  if (RAIN_CODES.has(code)) return "rain";
  return null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export const shownSideValue = (
  value: number,
  facts: Pick<SideFacts, "utcOffset">,
  at: Date = new Date(),
  daysAhead = 0,
): number =>
  shownTemperature(
    value,
    dateKeyAt(new Date(at.getTime() + daysAhead * DAY_MS), facts.utcOffset),
  );

export const shownSideTemperature = (
  facts: Pick<SideFacts, "temperature" | "utcOffset">,
  at: Date = new Date(),
): number => shownSideValue(facts.temperature, facts, at);

export const temperatureDelta = (
  left: SideFacts,
  right: SideFacts,
  at: Date = new Date(),
): { warm: Side | null; degrees: number } => {
  const degrees =
    shownSideTemperature(right, at) - shownSideTemperature(left, at);

  if (degrees === 0) return { warm: null, degrees: 0 };

  return { warm: degrees > 0 ? "right" : "left", degrees: Math.abs(degrees) };
};

export const pickHero = (left: SideFacts, right: SideFacts): Hero => {
  const leftPrecipitation = precipitationKind(left.weatherCode);
  const rightPrecipitation = precipitationKind(right.weatherCode);

  if (leftPrecipitation === "storm") return { kind: "storm", side: "left" };
  if (rightPrecipitation === "storm") return { kind: "storm", side: "right" };

  const { warm, degrees } = temperatureDelta(left, right);

  if (Boolean(leftPrecipitation) !== Boolean(rightPrecipitation)) {
    const wet: Side = leftPrecipitation ? "left" : "right";
    return {
      kind: "precipitation",
      wet,
      dry: wet === "left" ? "right" : "left",
      precipitation: (leftPrecipitation ??
        rightPrecipitation) as PrecipitationKind,
    };
  }

  if (warm && degrees >= NOTABLE_DEGREES)
    return { kind: "temperature", warm, degrees };

  if (left.isNight !== right.isNight) {
    const night: Side = left.isNight ? "left" : "right";
    return {
      kind: "daynight",
      night,
      day: night === "left" ? "right" : "left",
    };
  }

  if (warm && degrees >= NOTICEABLE_DEGREES)
    return { kind: "temperature", warm, degrees };

  return { kind: "same" };
};

const suits = (side: SideFacts): Activity["kind"] | null => {
  if (side.isNight || precipitationKind(side.weatherCode)) return null;

  if (
    side.temperature >= BEACH_DEGREES &&
    CLEAR_CODES.has(side.weatherCode) &&
    side.windSpeed < CALM_WIND
  ) {
    return "beach";
  }

  if (side.temperature >= WALK_DEGREES) return "walk";

  return null;
};

export const pickActivity = (left: SideFacts, right: SideFacts): Activity => {
  const leftKind = suits(left);
  const rightKind = suits(right);

  if (leftKind && !rightKind) return { kind: leftKind, side: "left" };
  if (rightKind && !leftKind) return { kind: rightKind, side: "right" };
  if (!leftKind || !rightKind) return null;
  if (leftKind !== rightKind) {
    return leftKind === "beach"
      ? { kind: "beach", side: "left" }
      : { kind: "beach", side: "right" };
  }

  const { warm } = temperatureDelta(left, right);
  return warm ? { kind: leftKind, side: warm } : null;
};
