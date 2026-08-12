export type Side = "left" | "right";

export type PrecipitationKind = "rain" | "snow" | "storm";

export type SideFacts = {
  weatherCode: number;
  temperature: number;
  windSpeed: number;
  isNight: boolean;
};

export type MetricKey = "rain" | "wind" | "day";

export type MetricFacts = {
  precipitation: number;
  windSpeed: number;
  tempMax: number;
  tempMin: number;
};

export type Metric = { key: MetricKey; notable: boolean };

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
const RAIN_POINTS = 15;
const WIND_GAP = 5;
const DAY_DEGREES = 2;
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

export const temperatureDelta = (
  left: SideFacts,
  right: SideFacts,
): { warm: Side | null; degrees: number } => {
  const degrees = Math.floor(right.temperature) - Math.floor(left.temperature);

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

const differ = (left: number, right: number, gap: number): boolean => {
  if (!Number.isFinite(left) || !Number.isFinite(right)) return false;
  return Math.abs(Math.round(right) - Math.round(left)) >= gap;
};

export const compareMetrics = (
  left: MetricFacts,
  right: MetricFacts,
): Metric[] => [
  {
    key: "rain",
    notable: differ(left.precipitation, right.precipitation, RAIN_POINTS),
  },
  { key: "wind", notable: differ(left.windSpeed, right.windSpeed, WIND_GAP) },
  { key: "day", notable: differ(left.tempMax, right.tempMax, DAY_DEGREES) },
];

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
