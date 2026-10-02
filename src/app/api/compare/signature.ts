import { createHmac, timingSafeEqual } from "node:crypto";

export const SLOT_SECONDS = 900;
export const SLOT_TOLERANCE = 2;

export const PAYLOAD_VERSION = 4;

export type SignedWeather = {
  temperature: number;
  weatherCode: number;
  windSpeed: number;
  isNight: boolean;
  windNow: number | null;
  apparentTemperature: number | null;
  humidity: number | null;
  uvIndexMax: number | null;
  tempMin: number | null;
  tempMax: number | null;
  precipitation: number | null;
  gusts: number | null;
  snowDepth: number | null;
  utcOffset: number | null;
  events: string;
};

export const currentSlot = (): number =>
  Math.floor(Date.now() / 1000 / SLOT_SECONDS);

const secret = (): string | null => process.env.COMPARE_SECRET || null;

const optional = (value: number | null, digits: number): string =>
  value === null ? "-" : value.toFixed(digits);

const payload = (
  lat: number,
  lon: number,
  weather: SignedWeather,
  slot: number,
): string =>
  [
    PAYLOAD_VERSION,
    lat.toFixed(4),
    lon.toFixed(4),
    weather.temperature.toFixed(1),
    weather.weatherCode,
    weather.windSpeed.toFixed(1),
    weather.isNight ? 1 : 0,
    optional(weather.windNow, 1),
    optional(weather.apparentTemperature, 1),
    optional(weather.humidity, 0),
    optional(weather.uvIndexMax, 1),
    optional(weather.tempMin, 1),
    optional(weather.tempMax, 1),
    optional(weather.precipitation, 0),
    optional(weather.gusts, 1),
    optional(weather.snowDepth, 3),
    optional(weather.utcOffset, 0),
    weather.events,
    slot,
  ].join("|");

export const signWeather = (
  lat: number,
  lon: number,
  weather: SignedWeather,
  slot: number,
): string | null => {
  const key = secret();
  if (!key) return null;

  return createHmac("sha256", key)
    .update(payload(lat, lon, weather, slot))
    .digest("hex");
};

export const verifyWeather = (
  lat: number,
  lon: number,
  weather: SignedWeather,
  slot: number,
  signature: string | null,
): boolean => {
  if (!secret() || !signature) return false;
  if (!Number.isInteger(slot)) return false;
  if (Math.abs(currentSlot() - slot) > SLOT_TOLERANCE) return false;

  const expected = signWeather(lat, lon, weather, slot);
  if (!expected || expected.length !== signature.length) return false;

  return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
};
