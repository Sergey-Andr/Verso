import {
  DailyWeatherForecastData,
  WeatherForecastData,
} from "@/types/forecast";

export type DayTalkItem = {
  key: string;
  time?: string;
  when?: "noon" | "afternoon" | "evening";
};

type Day = DailyWeatherForecastData;
type Wet = "rain" | "snow" | "thunder" | "ice";

export const TOMORROW_FROM_HOUR = 20;
const DAY_START = 7;
const DAY_END = 21;
const WET_DAY_HOURS = 3;
const EVENING = 17;
const RECENT_HOURS = 3;
const STRONG_WIND = 25;
const STRONG_GUST = 40;

const wetKind = (code: number): Wet | null => {
  if (!Number.isFinite(code) || code < 51) return null;
  if (code >= 95) return "thunder";
  if (code === 66 || code === 67) return "ice";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  return "rain";
};

const codes = (day?: Day) =>
  Array.isArray(day?.hourlyWeatherCode)
    ? day!.hourlyWeatherCode!.map(Number)
    : [];

const hoursOf = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

const fmt = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

const whenOf = (hour: number): DayTalkItem["when"] =>
  hour < 13 ? "noon" : hour < 17 ? "afternoon" : "evening";

export const isWetDay = (day?: Day) => {
  const c = codes(day);
  return (
    hoursOf(DAY_START, DAY_END).filter((h) => wetKind(c[h])).length >=
    WET_DAY_HOURS
  );
};

const isGreyDay = (day?: Day) => {
  const c = codes(day);
  const lit = hoursOf(DAY_START, DAY_END).filter(
    (h) => (day?.isDay?.[h] ?? 1) === 1,
  );
  if (!lit.length || !c.length) return false;
  return (
    lit.filter((h) => c[h] === 3 || c[h] === 45 || c[h] === 48 || wetKind(c[h]))
      .length /
      lit.length >=
    0.7
  );
};

const isSunnyDay = (day?: Day) => {
  const c = codes(day);
  const lit = hoursOf(DAY_START, DAY_END).filter(
    (h) => (day?.isDay?.[h] ?? 1) === 1,
  );
  if (!lit.length || !c.length) return false;
  return lit.filter((h) => c[h] === 0 || c[h] === 1).length / lit.length >= 0.6;
};

const strongAt = (day: Day, h: number) =>
  (day.windSpeed?.[h] ?? 0) >= STRONG_WIND ||
  (day.windGusts?.[h] ?? 0) >= STRONG_GUST;

const precipToday = (day: Day, from: number): DayTalkItem | null => {
  const c = codes(day);
  const window = hoursOf(from, DAY_END);
  const wet = window.filter((h) => wetKind(c[h]));
  if (!wet.length) return null;

  const severe = wet.find((h) => wetKind(c[h]) === "thunder");
  if (severe !== undefined) return { key: "thunder", time: fmt(severe) };
  if (wet.some((h) => wetKind(c[h]) === "ice")) return { key: "ice" };

  const kind =
    wet.filter((h) => wetKind(c[h]) === "snow").length * 2 >= wet.length
      ? "snow"
      : "rain";
  if (wetKind(c[from])) {
    let end = from;
    while (end + 1 <= DAY_END && wetKind(c[end + 1])) end += 1;
    return end >= DAY_END - 1
      ? { key: from >= EVENING ? `${kind}_night` : `${kind}_all` }
      : { key: `${kind}_ends`, time: fmt(end + 1) };
  }
  return { key: `${kind}_later`, time: fmt(wet[0]) };
};

const duration = (
  wetLeft: boolean,
  wetMorning: boolean,
  wetYesterday: boolean,
  next: Day[],
): DayTalkItem | null => {
  const [d1, d2] = next;
  if (wetLeft) {
    if (!d1) return null;
    if (isWetDay(d1))
      return { key: d2 && isWetDay(d2) ? "wet_days" : "wet_tomorrow" };
    return { key: "dry_tomorrow" };
  }
  if (d1 && isWetDay(d1)) return { key: "rain_returns" };
  if (wetMorning) return { key: "rain_over" };
  if (wetYesterday) return { key: "dry_after_wet" };
  return null;
};

const wind = (day: Day, from: number, rainy: boolean): DayTalkItem | null => {
  const first = hoursOf(from, DAY_END).find((h) => strongAt(day, h));
  if (first === undefined) return null;
  if (rainy) return { key: "wind_rain" };
  return first >= from + 2
    ? { key: "wind_later", when: whenOf(first) }
    : { key: "wind_strong" };
};

const sky = (
  yesterday: Day | undefined,
  today: Day,
  tomorrow: Day | undefined,
  from: number,
): DayTalkItem | null => {
  const c = codes(today);
  const lit = hoursOf(from, DAY_END).filter(
    (h) => (today.isDay?.[h] ?? 0) === 1,
  );
  if (lit.length < 2) return { key: "calm" };
  const sunny = (h: number) => c[h] === 0 || c[h] === 1;
  const sunnyShare = lit.filter(sunny).length / lit.length;
  if (sunnyShare >= 0.6)
    return {
      key: yesterday && isGreyDay(yesterday) ? "sun_after_grey" : "sun",
    };
  const clears = lit.find(
    (h, i) => i >= 1 && sunny(h) && lit.slice(i).every(sunny),
  );
  if (clears !== undefined && !sunny(lit[0]))
    return { key: "clears_later", when: whenOf(clears) };
  if (sunnyShare <= 0.2) {
    if (yesterday && isGreyDay(yesterday) && tomorrow && isGreyDay(tomorrow))
      return { key: "grey_streak" };
    return { key: "grey" };
  }
  return null;
};

const tomorrowTalk = (tomorrow: Day): DayTalkItem[] => {
  const c = codes(tomorrow);
  const items: DayTalkItem[] = [];
  const wet = hoursOf(DAY_START, DAY_END).filter((h) => wetKind(c[h]));
  if (wet.length >= WET_DAY_HOURS) {
    const snow =
      wet.filter((h) => wetKind(c[h]) === "snow").length * 2 >= wet.length;
    items.push({ key: snow ? "tm_snow" : "tm_rain" });
  }
  if (hoursOf(DAY_START, DAY_END).some((h) => strongAt(tomorrow, h)))
    items.push({ key: items.length ? "tm_and_wind" : "tm_wind" });
  if (!items.length) {
    if (isSunnyDay(tomorrow)) items.push({ key: "tm_sun" });
    else if (isGreyDay(tomorrow)) items.push({ key: "tm_grey" });
    else items.push({ key: "tm_dry" });
  }
  return items.slice(0, 2);
};

export const buildDayTalk = (
  weather: WeatherForecastData,
  dayKey: string,
  hour: number,
): DayTalkItem[] => {
  const keys = Object.keys(weather).sort();
  const index = keys.indexOf(dayKey);
  const today = weather[dayKey];
  if (index < 0 || !today || !codes(today).length) return [];
  const yesterday = index > 0 ? weather[keys[index - 1]] : undefined;
  const next = keys.slice(index + 1).map((k) => weather[k]);

  if (hour >= TOMORROW_FROM_HOUR) {
    const tomorrow = next[0];
    if (!tomorrow) return [];
    return tomorrowTalk(tomorrow);
  }

  const from = Math.max(hour, 0);
  const precip = precipToday(today, from);
  const items: DayTalkItem[] = [];
  if (precip) items.push(precip);

  const rainy = !!precip && !["snow_later", "rain_later"].includes(precip.key);
  const blow = wind(today, from, rainy);
  const c = codes(today);
  const wetMorning = hoursOf(
    Math.max(DAY_START, from - RECENT_HOURS),
    from - 1,
  ).some((h) => wetKind(c[h]));
  const days = duration(
    !!precip,
    wetMorning,
    !!yesterday && isWetDay(yesterday),
    next,
  );

  if (precip) {
    if (blow && blow.key === "wind_rain") items.push(blow);
    else if (days) items.push(days);
    else if (blow) items.push(blow);
    return items.slice(0, 2);
  }

  if (blow) items.push(blow);
  if (days) items.push(days);
  if (items.length < 2 && !blow) {
    const s = sky(yesterday, today, next[0], from);
    if (s && !(s.key === "calm" && items.length)) items.push(s);
  }
  return items.slice(0, 2);
};

export const pickVariant = (seed: string, count = 2) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % count) + 1;
};
