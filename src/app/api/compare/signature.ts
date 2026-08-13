import { createHmac, timingSafeEqual } from "node:crypto";

export const SLOT_SECONDS = 900;
export const SLOT_TOLERANCE = 2;

export type SignedWeather = {
  temperature: number;
  weatherCode: number;
  windSpeed: number;
  isNight: boolean;
};

export const currentSlot = (): number =>
  Math.floor(Date.now() / 1000 / SLOT_SECONDS);

const secret = (): string | null => process.env.COMPARE_SECRET || null;

const payload = (
  lat: number,
  lon: number,
  weather: SignedWeather,
  slot: number,
): string =>
  [
    lat.toFixed(4),
    lon.toFixed(4),
    weather.temperature.toFixed(1),
    weather.weatherCode,
    weather.windSpeed.toFixed(1),
    weather.isNight ? 1 : 0,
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
