import { DailyWeatherForecastData } from "@/types/forecast";
import { buildDaySegments, PRECIP_GLYPHS } from "@/utils/daySegments";
import ruTranslation from "@/locales/ru/translation.json";

const MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

const WEATHER = (
  ruTranslation as { weather: Record<string, { description: string }> }
).weather;

const describe = (code: number) => WEATHER[String(code)]?.description ?? null;

const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);

const hh = (hour: number) => `${hour}:00`;

const signed = (value: number) => {
  const n = Math.round(value);
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return "0";
};

const range = (values: number[]) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return Math.round(min) === Math.round(max)
    ? `около ${signed(max)}`
    : `от ${signed(min)} до ${signed(max)}`;
};

const nums = (raw: unknown, from: number, to: number): number[] =>
  Array.isArray(raw)
    ? raw
        .slice(from, to + 1)
        .map(Number)
        .filter(Number.isFinite)
    : [];

const monthPart = (date: string) => {
  const [, m, d] = date.split("-").map(Number);
  if (!m || !d) return null;
  const part = d <= 10 ? "Начало" : d <= 20 ? "Середина" : "Конец";
  return `${part} ${MONTHS[m - 1]}.`;
};

const windWord = (speed: number) =>
  speed < 12
    ? "слабый"
    : speed < 25
      ? "умеренный"
      : speed < 40
        ? "сильный"
        : "очень сильный";

export const DAY_NOTE_LAST_HOUR = 20;

export const buildDayFacts = (
  day: DailyWeatherForecastData,
  hour: number,
  nextDay?: DailyWeatherForecastData,
): string | null => {
  if (hour > DAY_NOTE_LAST_HOUR) return null;
  const last = 23;
  const temps = nums(day.temperature, hour, last);
  if (!temps.length) return null;

  const parts: string[] = [];
  const month = monthPart(day.date);
  if (month) parts.push(month);
  parts.push(`Сейчас ${hh(hour)}.`);

  const dayTemps = nums(day.temperature, hour, DAY_NOTE_LAST_HOUR);
  const dayFeels = nums(day.feelsLike, hour, DAY_NOTE_LAST_HOUR);
  if (dayTemps.length) {
    let line = `До вечера ${range(dayTemps)}`;
    const gap =
      dayFeels.length === dayTemps.length
        ? Math.max(...dayTemps.map((t, i) => Math.abs(t - dayFeels[i])))
        : 0;
    if (gap >= 3) line += `, ощущается ${range(dayFeels)}`;
    parts.push(`${line}.`);
  }

  const night = [
    ...nums(day.temperature, 22, 23),
    ...nums(nextDay?.temperature, 0, 6),
  ];
  if (night.length) parts.push(`Ночью до ${signed(Math.min(...night))}.`);

  const segments = buildDaySegments(day).filter((s) => s.to >= hour);
  const precip = segments.filter((s) => PRECIP_GLYPHS.includes(s.glyph));
  const dry = segments.filter((s) => !PRECIP_GLYPHS.includes(s.glyph));
  precip.forEach((s) => {
    const what = describe(s.code);
    if (!what) return;
    const from = Math.max(s.from, hour);
    const to = Math.min(s.to + 1, 23);
    parts.push(
      from <= hour
        ? `${what} сейчас и до ${hh(to)}.`
        : `${what} с ${hh(from)} до ${hh(to)}.`,
    );
  });
  if (!precip.length) parts.push("Без осадков.");
  const sky = dry.map((s) => describe(s.code)).filter(Boolean) as string[];
  const uniqueSky = [...new Set(sky)];
  if (uniqueSky.length === 1) parts.push(`${uniqueSky[0]}.`);
  else if (uniqueSky.length > 1)
    parts.push(
      `${uniqueSky[0]}, потом ${uniqueSky.slice(1).map(lowerFirst).join(", потом ")}.`,
    );

  const speeds = nums(day.windSpeed, hour, last);
  const gusts = nums(day.windGusts, hour, last);
  if (speeds.length) {
    const max = Math.max(...speeds);
    let line = `Ветер ${windWord(max)}, до ${Math.round(max)} км/ч`;
    const peak = gusts.length ? Math.max(...gusts) : 0;
    if (peak >= 30) line += `, порывы до ${Math.round(peak)} км/ч`;
    parts.push(`${line}.`);
  }

  return parts.join(" ");
};
