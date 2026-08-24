import { precipitationKind } from "@/app/(components)/Compare/utils/compareModel";
import type { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import {
  BANDS,
  HARSH_UV,
  WIDE_RANGE,
  WIND_LIGHT,
  WIND_NOTICEABLE,
  WIND_STRONG,
  feelsLike,
  isClearCode,
  isHarshUv,
  modifiersOf,
  windBand,
  windBandOfSpeed,
} from "@/app/(components)/Compare/utils/sideMode";
import type {
  Season,
  SideMode,
} from "@/app/(components)/Compare/utils/sideMode";

export type DayEventId =
  | "feels_hotter"
  | "feels_colder"
  | "muggy"
  | "dry_heat"
  | "deceptive_sun"
  | "shade_reading"
  | "harsh_sun"
  | "uv_peak"
  | "windless"
  | "windy"
  | "wind_rises"
  | "wind_calms"
  | "wide_range"
  | "heat_peak"
  | "evening_relief"
  | "tropical_night"
  | "deep_frost"
  | "first_frost_risk"
  | "night_frost"
  | "thaw"
  | "black_ice"
  | "snowfall"
  | "blizzard"
  | "morning_fog"
  | "long_rain"
  | "rain_starts"
  | "rain_ends"
  | "rain_window"
  | "sun_break"
  | "fickle_day"
  | "heavy_rain"
  | "drizzle"
  | "grey_day"
  | "clear_day"
  | "gusts"
  | "deep_snow"
  | "heat_since"
  | "rain_since"
  | "morning_ice"
  | "dark_soon"
  | "laundry_weather"
  | "airing_window"
  | "open_window"
  | "calm_evening"
  | "clears_up"
  | "indian_summer"
  | "unexpected_warmth"
  | "early_dark"
  | "short_day"
  | "long_day"
  | "tomorrow_warmer"
  | "tomorrow_colder"
  | "tomorrow_rain"
  | "tomorrow_clears";

export type EventTopic =
  | "home"
  | "feels"
  | "sun"
  | "wind"
  | "range"
  | "temp"
  | "frost"
  | "precip"
  | "sky"
  | "rain"
  | "daylight"
  | "season"
  | "tomorrow";

export type DayEvent = {
  id: DayEventId;
  at?: number;
  until?: number;
  weight?: number;
};

export type DayCurve = {
  weatherCode: (number | null)[];
  temperature: (number | null)[];
  apparent: (number | null)[];
  wind: (number | null)[];
  uv: (number | null)[];
};

export type Tomorrow = {
  weatherCode: number | null;
  tempMin: number | null;
  tempMax: number | null;
  rainChance: number | null;
};

export type EventContext = {
  facts: SideFacts;
  season: Season;
  mode: SideMode;
  hour: number;
  curve?: DayCurve | null;
  tomorrow?: Tomorrow | null;
  sunsetHour?: number | null;
  daylightHours?: number | null;
};

export const EVENT_TOPIC: Record<DayEventId, EventTopic> = {
  feels_hotter: "feels",
  feels_colder: "feels",
  muggy: "feels",
  dry_heat: "feels",
  deceptive_sun: "feels",
  shade_reading: "sun",
  harsh_sun: "sun",
  uv_peak: "sun",
  windless: "wind",
  windy: "wind",
  wind_rises: "wind",
  wind_calms: "wind",
  wide_range: "range",
  heat_peak: "temp",
  evening_relief: "temp",
  tropical_night: "temp",
  deep_frost: "temp",
  first_frost_risk: "frost",
  night_frost: "frost",
  thaw: "season",
  black_ice: "precip",
  snowfall: "precip",
  blizzard: "precip",
  morning_fog: "sky",
  long_rain: "rain",
  rain_starts: "rain",
  rain_ends: "rain",
  rain_window: "rain",
  sun_break: "sky",
  fickle_day: "sky",
  heavy_rain: "rain",
  drizzle: "rain",
  grey_day: "sky",
  clear_day: "sky",
  gusts: "wind",
  deep_snow: "precip",
  heat_since: "temp",
  rain_since: "rain",
  morning_ice: "frost",
  dark_soon: "daylight",
  laundry_weather: "home",
  airing_window: "home",
  open_window: "time",
  calm_evening: "wind",
  clears_up: "sky",
  indian_summer: "season",
  unexpected_warmth: "season",
  early_dark: "daylight",
  short_day: "daylight",
  long_day: "daylight",
  tomorrow_warmer: "tomorrow",
  tomorrow_colder: "tomorrow",
  tomorrow_rain: "tomorrow",
  tomorrow_clears: "tomorrow",
};

const ORDER: DayEventId[] = [
  "blizzard",
  "gusts",
  "black_ice",
  "morning_ice",
  "deep_snow",
  "deep_frost",
  "tropical_night",
  "shade_reading",
  "heat_peak",
  "heavy_rain",
  "drizzle",
  "rain_since",
  "heat_since",
  "open_window",
  "rain_window",
  "fickle_day",
  "rain_starts",
  "rain_ends",
  "wind_rises",
  "clears_up",
  "first_frost_risk",
  "night_frost",
  "thaw",
  "indian_summer",
  "unexpected_warmth",
  "snowfall",
  "long_rain",
  "muggy",
  "feels_hotter",
  "feels_colder",
  "deceptive_sun",
  "dry_heat",
  "uv_peak",
  "harsh_sun",
  "evening_relief",
  "wind_calms",
  "windless",
  "windy",
  "sun_break",
  "morning_fog",
  "grey_day",
  "clear_day",
  "wide_range",
  "airing_window",
  "calm_evening",
  "dark_soon",
  "laundry_weather",
  "early_dark",
  "short_day",
  "long_day",
  "tomorrow_rain",
  "tomorrow_colder",
  "tomorrow_warmer",
  "tomorrow_clears",
];

const MUGGY_HUMIDITY = 70;
const DRY_HUMIDITY = 40;
const FEELS_GAP = 3;
const DECEPTIVE_GAP = 4;
const TROPICAL_NIGHT = 20;
const DEEP_FROST = -15;
const LONG_RAIN_CHANCE = 70;
const ICE_RAIN_CHANCE = 40;
const TOMORROW_STEP = 5;
const TOMORROW_RAIN_CHANCE = 60;
const RELIEF_DROP = 5;
const PEAK_RISE = 2;
const EARLY_SUNSET = 18;
const SHORT_DAY = 8;
const LONG_DAY = 16;
const FOG_CODES = new Set([45, 48]);
const WINDOW_HOURS = 2;
const WET_DAY_SHARE = 0.5;
const FICKLE_SWINGS = 4;
const HEAVY_RAIN_CODES = new Set([65, 67, 82, 75, 86]);
const DRIZZLE_CODES = new Set([51, 53, 55, 56, 57]);
const GREY_CODE = 3;
const GUST_ALARM = 60;
const GUST_RATIO = 2;
const GUST_FLOOR = 40;
const DEEP_SNOW = 0.15;
const STREAK_HOURS = 3;
const DARK_SOON = 3;
const LAUNDRY_MIN = 12;
const LAUNDRY_UV = 3;
const MORNING_END = 10;
const AIRING_DROP = 4;
const EVENING_FROM = 17;

const known = (value: number | null | undefined): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

export const WEIGHT_STEPS = 10;

const over = (value: number, threshold: number, span: number): number => {
  if (!(span > 0)) return 0;
  const excess = (value - threshold) / span;
  if (excess <= 0) return 0;
  if (excess >= 1) return 1;
  return Math.round(excess * WEIGHT_STEPS) / WEIGHT_STEPS;
};

const DAY_END = 24;
const NIGHT_HORIZON = 36;

const horizonOf = (context: EventContext): number =>
  context.mode === "night" ? NIGHT_HORIZON : DAY_END;

const rest = (
  values: (number | null)[] | undefined,
  hour: number,
  limit = DAY_END,
): { at: number; value: number }[] => {
  if (!values) return [];
  const out: { at: number; value: number }[] = [];
  for (let at = hour + 1; at < Math.min(values.length, limit); at++) {
    const value = known(values[at]);
    if (value !== null) out.push({ at, value });
  }
  return out;
};

const before = (
  values: (number | null)[] | undefined,
  hour: number,
): { at: number; value: number }[] => {
  if (!values) return [];
  const out: { at: number; value: number }[] = [];
  for (let at = 0; at <= Math.min(hour, values.length - 1); at++) {
    const value = known(values[at]);
    if (value !== null) out.push({ at, value });
  }
  return out;
};

const streakStart = (
  entries: { at: number; value: number }[],
  match: (value: number) => boolean,
): number | null => {
  let from: number | null = null;
  for (const entry of entries)
    from = match(entry.value) ? (from ?? entry.at) : null;
  if (from === null) return null;
  const last = entries[entries.length - 1];
  return last.at - from + 1 >= STREAK_HOURS ? from : null;
};

const firstWhere = (
  entries: { at: number; value: number }[],
  match: (value: number) => boolean,
): number | null => entries.find((entry) => match(entry.value))?.at ?? null;

const peak = (
  entries: { at: number; value: number }[],
): { at: number; value: number } | null =>
  entries.reduce<{ at: number; value: number } | null>(
    (best, entry) => (best === null || entry.value > best.value ? entry : best),
    null,
  );

const timedWind = (context: EventContext, found: DayEvent[]): void => {
  const entries = rest(context.curve?.wind, context.hour, horizonOf(context));
  if (!entries.length) return;

  const band = windBand(context.facts);
  if (band === "calm" || band === "light") {
    const at = firstWhere(
      entries,
      (value) =>
        windBandOfSpeed(value) === "noticeable" ||
        windBandOfSpeed(value) === "strong",
    );
    if (at !== null) found.push({ id: "wind_rises", at });
    return;
  }

  const at = firstWhere(entries, (value) => windBandOfSpeed(value) === "calm");
  if (at !== null) found.push({ id: "wind_calms", at });
};

const spell = (
  entries: { at: number; value: number }[],
  match: (value: number) => boolean,
  length: number,
): { at: number; until: number } | null => {
  let from: number | null = null;

  for (const entry of entries) {
    if (!match(entry.value)) {
      from = null;
      continue;
    }
    if (from === null) from = entry.at;
    if (entry.at - from + 1 >= length) {
      const last = entries.filter(
        (item) => item.at >= (from as number) && match(item.value),
      );
      return { at: from, until: last[last.length - 1].at };
    }
  }

  return null;
};

const timedSky = (context: EventContext, found: DayEvent[]): void => {
  const entries = rest(
    context.curve?.weatherCode,
    context.hour,
    horizonOf(context),
  );
  if (!entries.length) return;

  const wetNow = precipitationKind(context.facts.weatherCode) !== null;

  if (wetNow) {
    const at = firstWhere(entries, (code) => precipitationKind(code) === null);
    const returns = entries.some(
      (entry) => at !== null && entry.at > at && precipitationKind(entry.value),
    );
    if (at !== null && !returns) found.push({ id: "rain_ends", at });
  } else {
    const at = firstWhere(entries, (code) => precipitationKind(code) !== null);
    if (at !== null) found.push({ id: "rain_starts", at });
  }

  const wetHours = entries.filter(
    (entry) => precipitationKind(entry.value) !== null,
  ).length;

  const swings = entries.filter(
    (entry, index) => index > 0 && entry.value !== entries[index - 1].value,
  ).length;
  if (swings >= FICKLE_SWINGS) {
    found.push({ id: "fickle_day", weight: over(swings, FICKLE_SWINGS, 8) });
  }

  if (wetHours / entries.length >= WET_DAY_SHARE) {
    const gap = spell(
      entries,
      (code) => precipitationKind(code) === null,
      WINDOW_HOURS,
    );
    if (gap) {
      found.push({
        id: "rain_window",
        at: gap.at,
        until: gap.until,
        weight: over(gap.until - gap.at + 1, WINDOW_HOURS, 6),
      });
    }
  }

  if (!isClearCode(context.facts.weatherCode)) {
    const at = firstWhere(entries, (code) => isClearCode(code));
    if (at !== null) found.push({ id: "clears_up", at });

    if (!wetHours) {
      const sun = spell(entries, (code) => isClearCode(code), WINDOW_HOURS);
      if (sun) {
        found.push({
          id: "sun_break",
          at: sun.at,
          until: sun.until,
          weight: over(sun.until - sun.at + 1, WINDOW_HOURS, 6),
        });
      }
    }
  }
};

const timedHeat = (context: EventContext, found: DayEvent[]): void => {
  const entries = rest(context.curve?.apparent, context.hour);
  if (!entries.length) return;

  const now = feelsLike(context.facts);
  const top = peak(entries);

  if (top && top.value - now >= PEAK_RISE) {
    found.push({
      id: "heat_peak",
      at: top.at,
      weight: over(top.value - now, PEAK_RISE, 8),
    });
  }

  const cool = entries.find((entry) => now - entry.value >= RELIEF_DROP);
  if (cool) {
    found.push({
      id: "evening_relief",
      at: cool.at,
      weight: over(now - cool.value, RELIEF_DROP, 8),
    });
  }
};

const airing = (context: EventContext, found: DayEvent[]): void => {
  if (context.mode !== "scorch" && context.mode !== "warm") return;

  const temps = rest(context.curve?.apparent, context.hour);
  const winds = context.curve?.wind;
  if (!temps.length || !winds) return;

  const now = feelsLike(context.facts);
  const open = temps.filter(
    (entry) =>
      now - entry.value >= AIRING_DROP &&
      windBandOfSpeed(known(winds[entry.at]) ?? 0) !== "calm",
  );

  if (open.length >= WINDOW_HOURS) {
    found.push({
      id: "airing_window",
      at: open[0].at,
      until: open[open.length - 1].at,
      weight: over(open.length, WINDOW_HOURS, 6),
    });
  }
};

const openWindow = (context: EventContext, found: DayEvent[]): void => {
  const codes = context.curve?.weatherCode;
  const temps = context.curve?.apparent;
  const winds = context.curve?.wind;
  if (!codes || !temps || !winds) return;

  const band = BANDS[context.season];
  const hours = rest(codes, context.hour).map((entry) => ({
    at: entry.at,
    value:
      precipitationKind(entry.value) === null &&
      (known(temps[entry.at]) ?? -99) >= band.walk &&
      (known(temps[entry.at]) ?? 99) < band.scorch &&
      windBandOfSpeed(known(winds[entry.at]) ?? 0) !== "strong"
        ? 1
        : 0,
  }));

  const open = spell(hours, (value) => value === 1, WINDOW_HOURS);
  const closed = hours.filter((entry) => entry.value === 0).length;
  if (open && open.until > open.at && closed > 0) {
    found.push({
      id: "open_window",
      at: open.at,
      until: open.until,
      weight: over(open.until - open.at + 1, WINDOW_HOURS, 6),
    });
  }
};

const calmEvening = (context: EventContext, found: DayEvent[]): void => {
  const band = windBand(context.facts);
  if (band !== "noticeable" && band !== "strong") return;

  const at = firstWhere(
    rest(context.curve?.wind, context.hour).filter(
      (entry) => entry.at >= EVENING_FROM,
    ),
    (value) => windBandOfSpeed(value) === "calm",
  );
  if (at !== null) found.push({ id: "calm_evening", at });
};

const timedSun = (context: EventContext, found: DayEvent[]): void => {
  const top = peak(rest(context.curve?.uv, context.hour));
  if (top && isHarshUv(top.value)) {
    found.push({
      id: "uv_peak",
      at: top.at,
      weight: over(top.value, HARSH_UV, 4),
    });
  }
};

const streaks = (context: EventContext, found: DayEvent[]): void => {
  if (context.mode === "scorch") {
    const from = streakStart(
      before(context.curve?.apparent, context.hour),
      (value) => value >= feelsLike(context.facts) - 4,
    );
    if (from !== null) {
      found.push({
        id: "heat_since",
        at: from,
        weight: over(context.hour - from + 1, STREAK_HOURS, 9),
      });
    }
  }

  if (precipitationKind(context.facts.weatherCode)) {
    const from = streakStart(
      before(context.curve?.weatherCode, context.hour),
      (code) => precipitationKind(code) !== null,
    );
    if (from !== null) {
      found.push({
        id: "rain_since",
        at: from,
        weight: over(context.hour - from + 1, STREAK_HOURS, 9),
      });
    }
  }

  const tomorrowNight = (context.curve?.temperature ?? []).slice(
    24,
    24 + MORNING_END,
  );
  const wetToday = (context.curve?.weatherCode ?? [])
    .slice(context.hour, 24)
    .some((code) => code !== null && precipitationKind(code) !== null);

  if (wetToday) {
    const at = tomorrowNight.findIndex((value) => value !== null && value <= 0);
    if (at >= 0) found.push({ id: "morning_ice", at });
  }
};

const daylight = (context: EventContext, found: DayEvent[]): void => {
  const sunset = known(context.sunsetHour);
  const hours = known(context.daylightHours);

  if (
    sunset !== null &&
    sunset - context.hour > 0 &&
    sunset - context.hour <= DARK_SOON
  ) {
    found.push({ id: "dark_soon", at: Math.round(sunset) });
  }

  if (sunset !== null && sunset < EARLY_SUNSET) {
    found.push({
      id: "early_dark",
      at: Math.round(sunset),
      weight: over(EARLY_SUNSET - sunset, 0, 3),
    });
  }
  if (hours !== null && hours < SHORT_DAY) {
    found.push({ id: "short_day", weight: over(SHORT_DAY - hours, 0, 3) });
  }
  if (hours !== null && hours > LONG_DAY) {
    found.push({ id: "long_day", weight: over(hours - LONG_DAY, 0, 3) });
  }
};

const nextDay = (context: EventContext, found: DayEvent[]): void => {
  const tomorrow = context.tomorrow;
  if (!tomorrow) return;

  const today = known(context.facts.tempMax);
  const high = known(tomorrow.tempMax);

  if (today !== null && high !== null) {
    if (high - today >= TOMORROW_STEP) {
      found.push({
        id: "tomorrow_warmer",
        weight: over(high - today, TOMORROW_STEP, 8),
      });
    }
    if (today - high >= TOMORROW_STEP) {
      found.push({
        id: "tomorrow_colder",
        weight: over(today - high, TOMORROW_STEP, 8),
      });
    }
  }

  const wetNow = precipitationKind(context.facts.weatherCode) !== null;
  const wetThen =
    tomorrow.weatherCode !== null &&
    precipitationKind(tomorrow.weatherCode) !== null;
  const chance = known(tomorrow.rainChance) ?? 0;

  if (!wetNow && (wetThen || chance >= TOMORROW_RAIN_CHANCE)) {
    found.push({
      id: "tomorrow_rain",
      weight: over(chance, TOMORROW_RAIN_CHANCE, 100 - TOMORROW_RAIN_CHANCE),
    });
  }
  if (wetNow && !wetThen && chance < TOMORROW_RAIN_CHANCE) {
    found.push({ id: "tomorrow_clears" });
  }
};

const steady = (context: EventContext, found: DayEvent[]): void => {
  const { facts, season, mode } = context;
  const modifiers = modifiersOf(facts);
  const gap = modifiers.feelsGap;
  const humidity = known(facts.humidity);
  const low = known(facts.tempMin);
  const high = known(facts.tempMax);
  const chance = known(facts.precipitation);
  const feels = feelsLike(facts);
  const clear = isClearCode(facts.weatherCode);
  const precipitation = precipitationKind(facts.weatherCode);

  if (gap !== null && gap >= FEELS_GAP) {
    found.push({ id: "feels_hotter", weight: over(gap, FEELS_GAP, 7) });
  }
  if (gap !== null && gap <= -FEELS_GAP) {
    found.push({ id: "feels_colder", weight: over(-gap, FEELS_GAP, 7) });
  }
  if (modifiers.muggy && (humidity ?? 0) >= MUGGY_HUMIDITY) {
    found.push({
      id: "muggy",
      weight: over(humidity ?? 0, MUGGY_HUMIDITY, 100 - MUGGY_HUMIDITY),
    });
  }
  if (
    humidity !== null &&
    humidity <= DRY_HUMIDITY &&
    (mode === "scorch" || mode === "beach" || mode === "warm")
  ) {
    found.push({
      id: "dry_heat",
      weight: over(DRY_HUMIDITY - (humidity ?? DRY_HUMIDITY), 0, DRY_HUMIDITY),
    });
  }
  if (season === "warming" && clear && gap !== null && gap <= -DECEPTIVE_GAP) {
    found.push({
      id: "deceptive_sun",
      weight: over(-(gap ?? 0), DECEPTIVE_GAP, 6),
    });
  }

  const uv = known(facts.uvIndexMax) ?? 0;
  if (modifiers.harshSun) {
    found.push({
      id: clear ? "shade_reading" : "harsh_sun",
      weight: over(uv, HARSH_UV, 4),
    });
  }

  const speed = known(facts.windNow) ?? facts.windSpeed;
  const band = windBand(facts);
  if (band === "calm") {
    found.push({ id: "windless", weight: over(WIND_LIGHT - speed, 0, WIND_LIGHT) });
  }
  if (band === "noticeable" || band === "strong") {
    found.push({
      id: "windy",
      weight: over(speed, WIND_NOTICEABLE, WIND_STRONG - WIND_NOTICEABLE),
    });
  }

  if (modifiers.wideRange) {
    found.push({
      id: "wide_range",
      weight: over((high ?? 0) - (low ?? 0), WIDE_RANGE, WIDE_RANGE),
    });
  }
  if (season === "summer" && (low ?? -99) >= TROPICAL_NIGHT) {
    found.push({
      id: "tropical_night",
      weight: over(low ?? 0, TROPICAL_NIGHT, 6),
    });
  }
  if (feels <= DEEP_FROST) {
    found.push({ id: "deep_frost", weight: over(-feels, -DEEP_FROST, 15) });
  }

  if (season === "cooling" && low !== null && low <= 0 && (high ?? 0) > 8) {
    found.push({ id: "first_frost_risk", weight: over(-low, 0, 5) });
  }
  if (season === "warming" && low !== null && low <= 0 && (high ?? 0) >= 10) {
    found.push({ id: "night_frost", weight: over(-low, 0, 5) });
  }
  if (season === "winter" && facts.temperature > 2) {
    found.push({ id: "thaw", weight: over(facts.temperature, 2, 8) });
  }
  if (
    low !== null &&
    high !== null &&
    low < 0 &&
    high > 0 &&
    (chance ?? 0) >= ICE_RAIN_CHANCE
  ) {
    found.push({
      id: "black_ice",
      weight: over(chance ?? 0, ICE_RAIN_CHANCE, 100 - ICE_RAIN_CHANCE),
    });
  }

  if (precipitation === "snow") {
    found.push(
      band === "strong"
        ? { id: "blizzard", weight: over(speed, WIND_STRONG, WIND_STRONG) }
        : { id: "snowfall" },
    );
  }
  if (HEAVY_RAIN_CODES.has(facts.weatherCode)) {
    found.push({ id: "heavy_rain", weight: over(chance ?? 0, 50, 50) });
  }
  if (DRIZZLE_CODES.has(facts.weatherCode)) found.push({ id: "drizzle" });
  if (facts.weatherCode === GREY_CODE) found.push({ id: "grey_day" });
  if (isClearCode(facts.weatherCode)) found.push({ id: "clear_day" });
  if (FOG_CODES.has(facts.weatherCode)) found.push({ id: "morning_fog" });
  if ((chance ?? 0) >= LONG_RAIN_CHANCE) {
    found.push({
      id: "long_rain",
      weight: over(chance ?? 0, LONG_RAIN_CHANCE, 100 - LONG_RAIN_CHANCE),
    });
  }

  const gust = known(facts.gusts);
  if (
    gust !== null &&
    gust >= GUST_FLOOR &&
    (gust >= GUST_ALARM || gust >= speed * GUST_RATIO)
  ) {
    found.push({ id: "gusts", weight: over(gust, GUST_FLOOR, 60) });
  }

  const depth = known(facts.snowDepth) ?? 0;
  if (depth >= DEEP_SNOW) {
    found.push({ id: "deep_snow", weight: over(depth, DEEP_SNOW, 0.35) });
  }

  if (
    !precipitation &&
    (chance ?? 0) < LONG_RAIN_CHANCE &&
    feels >= LAUNDRY_MIN &&
    (known(facts.uvIndexMax) ?? 0) >= LAUNDRY_UV &&
    (band === "light" || band === "noticeable")
  ) {
    found.push({ id: "laundry_weather" });
  }

  const warmBand = BANDS[season].warm;
  if (season === "cooling" && mode === "warm") {
    found.push({ id: "indian_summer", weight: over(feels, warmBand, 10) });
  }
  if (season === "warming" && (mode === "warm" || mode === "scorch")) {
    found.push({ id: "unexpected_warmth", weight: over(feels, warmBand, 10) });
  }
};

const withinClock = (event: DayEvent): DayEvent => ({
  ...event,
  ...(event.at === undefined ? {} : { at: event.at % DAY_END }),
  ...(event.until === undefined ? {} : { until: event.until % DAY_END }),
});

export const collectEvents = (context: EventContext): DayEvent[] => {
  if (context.mode === "storm") return [];

  const found: DayEvent[] = [];

  steady(context, found);
  streaks(context, found);
  timedWind(context, found);
  timedSky(context, found);
  timedHeat(context, found);
  timedSun(context, found);
  airing(context, found);
  openWindow(context, found);
  calmEvening(context, found);
  daylight(context, found);
  nextDay(context, found);

  const picked = ORDER.filter((id) =>
    found.some((event) => event.id === id),
  ).map((id) => withinClock(found.find((event) => event.id === id) as DayEvent));

  return picked.sort((left, right) => (right.weight ?? 0) - (left.weight ?? 0));
};

export const EVENT_ORDER: readonly DayEventId[] = ORDER;

const head = (event: DayEvent): string => {
  const weight = Math.round((event.weight ?? 0) * WEIGHT_STEPS);
  return weight ? `${event.id}@${weight}` : event.id;
};

const span = (event: DayEvent): string => {
  if (event.at === undefined) return head(event);
  if (event.until === undefined) return `${head(event)}:${event.at}`;
  return `${head(event)}:${event.at}-${event.until}`;
};

export const serializeEvents = (events: DayEvent[]): string =>
  events.map(span).join(",");

export const parseEvents = (raw: string | null): DayEvent[] => {
  if (!raw) return [];

  return raw
    .split(",")
    .map((chunk): DayEvent | null => {
      const [name, range] = chunk.split(":");
      const [id, mark] = name.split("@");
      if (!(id in EVENT_TOPIC)) return null;

      const steps = Number(mark);
      const weight =
        Number.isInteger(steps) && steps > 0 && steps <= WEIGHT_STEPS
          ? { weight: steps / WEIGHT_STEPS }
          : {};

      const [from, to] = (range ?? "")
        .split("-")
        .map((part) => (part === "" ? NaN : Number(part)));
      const valid = (value: number) =>
        Number.isInteger(value) && value >= 0 && value < 24;

      return {
        id: id as DayEventId,
        ...weight,
        ...(valid(from) ? { at: from } : {}),
        ...(valid(from) && valid(to) ? { until: to } : {}),
      };
    })
    .filter((event): event is DayEvent => event !== null);
};
