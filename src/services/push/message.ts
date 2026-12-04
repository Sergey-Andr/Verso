import { Language } from "@/constants/i18n";
import { cityPagePath } from "@/constants";
import { WeatherForecastData } from "@/types/forecast";
import uk from "@/locales/uk/translation.json";
import ru from "@/locales/ru/translation.json";
import en from "@/locales/en/translation.json";
import { PushMessage } from "@/services/push/send";

export const NOTICE_KINDS = [
  "thunder",
  "snow",
  "rain",
  "frost",
  "heat",
  "wind",
] as const;

export type NoticeKind = (typeof NOTICE_KINDS)[number] | "calm";

export const WINDOW_HOURS = 3;
export const STRONG_WIND_KMH = 36;
export const STRONG_GUST_KMH = 50;
export const FROST_FEELS_LIKE = -8;
export const HEAT_FEELS_LIKE = 30;
export const MAX_PHRASES = 2;

const THUNDER_CODES = [95, 96, 99];
const SNOW_CODES = [71, 73, 75, 77, 85, 86];
const RAIN_CODES = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82];

type PushStrings = typeof uk.notifications.push;

const STRINGS: Record<Language, PushStrings> = {
  uk: uk.notifications.push,
  ru: ru.notifications.push,
  en: en.notifications.push,
};

export type HourReading = {
  weatherCode?: number;
  windSpeed?: number;
  windGusts?: number;
  feelsLike?: number;
};

const pad2 = (n: number) => String(n).padStart(2, "0");

const cityDateAndHour = (now: Date, offsetSeconds: number) => {
  const shifted = new Date(now.getTime() + offsetSeconds * 1000);
  return {
    key: `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`,
    hour: shifted.getUTCHours(),
  };
};

const nextKey = (key: string): string => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

export const upcomingHours = (
  forecast: WeatherForecastData,
  now: Date,
): HourReading[] => {
  const offset = Object.values(forecast).find(
    (day) => typeof day?.utcOffsetSeconds === "number",
  )?.utcOffsetSeconds;
  if (typeof offset !== "number") return [];

  let { key, hour } = cityDateAndHour(now, offset);
  const hours: HourReading[] = [];
  while (hours.length < WINDOW_HOURS) {
    const day = forecast[key];
    if (!day) break;
    hours.push({
      weatherCode: day.hourlyWeatherCode?.[hour],
      windSpeed: day.windSpeed?.[hour],
      windGusts: day.windGusts?.[hour],
      feelsLike: day.feelsLike?.[hour] ?? day.temperature?.[hour],
    });
    hour += 1;
    if (hour === 24) {
      hour = 0;
      key = nextKey(key);
    }
  }
  return hours;
};

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const any = (hours: HourReading[], test: (h: HourReading) => boolean) =>
  hours.some(test);

export const noticeKinds = (hours: HourReading[]): NoticeKind[] => {
  const found = new Set<NoticeKind>();
  const hasCode = (codes: number[]) =>
    any(hours, (h) => finite(h.weatherCode) && codes.includes(h.weatherCode));

  if (hasCode(THUNDER_CODES)) found.add("thunder");
  if (hasCode(SNOW_CODES)) found.add("snow");
  else if (hasCode(RAIN_CODES)) found.add("rain");
  if (any(hours, (h) => finite(h.feelsLike) && h.feelsLike <= FROST_FEELS_LIKE))
    found.add("frost");
  if (any(hours, (h) => finite(h.feelsLike) && h.feelsLike >= HEAT_FEELS_LIKE))
    found.add("heat");
  if (
    any(
      hours,
      (h) =>
        (finite(h.windSpeed) && h.windSpeed >= STRONG_WIND_KMH) ||
        (finite(h.windGusts) && h.windGusts >= STRONG_GUST_KMH),
    )
  )
    found.add("wind");

  const ordered = NOTICE_KINDS.filter((kind) => found.has(kind)).slice(
    0,
    MAX_PHRASES,
  );
  return ordered.length ? ordered : ["calm"];
};

export type NotificationInput = {
  forecast: WeatherForecastData;
  cityLabel: string;
  lat: number;
  lon: number;
  placeId?: number | null;
  lang: Language;
  now: Date;
};

export const buildNotification = ({
  forecast,
  cityLabel,
  lat,
  lon,
  placeId,
  lang,
  now,
}: NotificationInput): PushMessage | null => {
  const hours = upcomingHours(forecast, now);
  if (!hours.length) return null;
  const strings = STRINGS[lang] ?? STRINGS.uk;
  return {
    title: strings.title.replace("{{city}}", cityLabel),
    body: noticeKinds(hours)
      .map((kind) => strings[kind])
      .join(" "),
    url: cityPagePath({ name: cityLabel, geonameId: placeId, lat, lon }, lang),
    tag: "verso-weather",
  };
};
