import { precipitationKind } from "@/app/(components)/Compare/utils/compareModel";
import type { SideFacts } from "@/app/(components)/Compare/utils/compareModel";

export type Season = "winter" | "warming" | "summer" | "cooling";

export type SideMode =
  | "storm"
  | "night"
  | "ice"
  | "frost"
  | "snow"
  | "slush"
  | "downpour"
  | "wet"
  | "drizzle"
  | "fog"
  | "windy"
  | "scorch"
  | "beach"
  | "warm"
  | "crisp"
  | "brisk"
  | "overcast"
  | "chilly";

export type WindBand = "calm" | "light" | "noticeable" | "strong";

export type SideModifiers = {
  wind: WindBand;
  harshSun: boolean;
  muggy: boolean;
  wideRange: boolean;
  warmNight: boolean;
  feelsGap: number | null;
};

export type SideReading = {
  season: Season;
  mode: SideMode;
  feels: number;
  modifiers: SideModifiers;
};

const NORTHERN: Season[] = [
  "winter",
  "winter",
  "warming",
  "warming",
  "warming",
  "summer",
  "summer",
  "summer",
  "cooling",
  "cooling",
  "cooling",
  "winter",
];

type Bands = { frost: number; walk: number; warm: number; scorch: number };

const BANDS: Record<Season, Bands> = {
  winter: { frost: -8, walk: 0, warm: 8, scorch: 28 },
  warming: { frost: -5, walk: 6, warm: 16, scorch: 30 },
  summer: { frost: 0, walk: 14, warm: 20, scorch: 32 },
  cooling: { frost: -5, walk: 8, warm: 17, scorch: 30 },
};

const CLEAR_CODES = new Set([0, 1]);
const FOG_CODES = new Set([45, 48]);
const DRIZZLE_CODES = new Set([51, 53, 55]);
const ICE_CODES = new Set([56, 57, 66, 67]);
const DOWNPOUR_CODES = new Set([65, 80, 81, 82]);
const OVERCAST_CODE = 3;

const SLUSH_RANGE = 2;
const HARSH_SUN_RELIEF = 3;
const HARSH_UV = 8;
const MUGGY_HUMIDITY = 70;
const WIDE_RANGE = 10;
const WARM_NIGHT = 20;

const WIND_LIGHT = 7;
const WIND_NOTICEABLE = 18;
const WIND_STRONG = 36;
const BEACH_WIND = 20;
const BEACH_DEGREES = 25;

const known = (value: number | null | undefined): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

export const seasonOf = (latitude: number, at: Date = new Date()): Season =>
  NORTHERN[latitude < 0 ? (at.getUTCMonth() + 6) % 12 : at.getUTCMonth()];

export const feelsLike = (facts: SideFacts): number =>
  known(facts.apparentTemperature) ?? facts.temperature;

export const windNow = (facts: SideFacts): number =>
  known(facts.windNow) ?? facts.windSpeed;

export const windBandOfSpeed = (speed: number): WindBand => {
  if (speed < WIND_LIGHT) return "calm";
  if (speed < WIND_NOTICEABLE) return "light";
  if (speed < WIND_STRONG) return "noticeable";
  return "strong";
};

export const windBand = (facts: SideFacts): WindBand =>
  windBandOfSpeed(windNow(facts));

export const isClearCode = (code: number): boolean => CLEAR_CODES.has(code);

export const isHarshUv = (uv: number | null): boolean =>
  uv !== null && uv >= HARSH_UV;

const harshSun = (facts: SideFacts): boolean =>
  (known(facts.uvIndexMax) ?? 0) >= HARSH_UV;

const beachable = (facts: SideFacts, feels: number): boolean =>
  feels >= BEACH_DEGREES &&
  CLEAR_CODES.has(facts.weatherCode) &&
  windNow(facts) < BEACH_WIND;

export const classifySide = (facts: SideFacts, season: Season): SideMode => {
  const precipitation = precipitationKind(facts.weatherCode);
  if (precipitation === "storm") return "storm";
  if (facts.isNight) return "night";

  if (precipitation) {
    if (ICE_CODES.has(facts.weatherCode)) return "ice";
    if (Math.abs(facts.temperature) < SLUSH_RANGE) return "slush";
    if (precipitation === "snow") return "snow";
    if (DRIZZLE_CODES.has(facts.weatherCode)) return "drizzle";
    if (DOWNPOUR_CODES.has(facts.weatherCode)) return "downpour";
    return "wet";
  }

  const bands = BANDS[season];
  const feels = feelsLike(facts);

  if (feels <= bands.frost) return "frost";
  if (feels >= bands.scorch) return "scorch";
  if (harshSun(facts) && feels >= bands.scorch - HARSH_SUN_RELIEF)
    return "scorch";
  if (FOG_CODES.has(facts.weatherCode)) return "fog";
  if (season === "summer" && beachable(facts, feels)) return "beach";
  if (windNow(facts) >= WIND_STRONG) return "windy";
  if (feels >= bands.warm) return "warm";
  if (CLEAR_CODES.has(facts.weatherCode)) return "crisp";
  if (facts.weatherCode === OVERCAST_CODE) return "overcast";
  if (feels >= bands.walk) return "brisk";
  return "chilly";
};

export const modifiersOf = (facts: SideFacts): SideModifiers => {
  const low = known(facts.tempMin);
  const high = known(facts.tempMax);
  const apparent = known(facts.apparentTemperature);

  return {
    wind: windBand(facts),
    harshSun: harshSun(facts),
    muggy:
      (known(facts.humidity) ?? 0) >= MUGGY_HUMIDITY &&
      feelsLike(facts) > facts.temperature,
    wideRange: low !== null && high !== null && high - low >= WIDE_RANGE,
    warmNight: low !== null && low >= WARM_NIGHT,
    feelsGap:
      apparent === null ? null : Math.round(apparent - facts.temperature),
  };
};

export const describeSide = (
  facts: SideFacts,
  at: Date = new Date(),
): SideReading => {
  const season = seasonOf(known(facts.latitude) ?? 0, at);

  return {
    season,
    mode: classifySide(facts, season),
    feels: feelsLike(facts),
    modifiers: modifiersOf(facts),
  };
};
